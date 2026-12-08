const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const { appCache, DOCTORS_CACHE_KEY } = require('../utils/cache');

function isValidObjectId(id) {
  return typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id) && mongoose.Types.ObjectId.isValid(id);
}

async function supportsTransactions() {
  try {
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    return Boolean(hello && hello.setName);
  } catch {
    return false;
  }
}

function formatDoctorRecord(doc) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  const userObj = obj.userId && typeof obj.userId === 'object' ? obj.userId : null;
  return {
    ...obj,
    email: userObj?.email || obj.email || '',
    phone: userObj?.phone || obj.phone || '',
    accountActive: userObj ? userObj.isActive !== false : obj.isActive !== false,
  };
}

/**
 * POST /api/v1/admin/doctors
 * Admin-only endpoint creating both a doctor User login account and linked Doctor profile.
 * Uses MongoDB transactions on replica sets and compensating rollback on standalone instances.
 */
async function createDoctor(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      phone,
      specialization,
      consultationFee,
      isAvailable,
    } = req.body || {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Doctor full name is required (minimum 2 characters).',
      });
    }

    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'A valid email address is required.',
      });
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Initial password must be at least 6 characters long.',
      });
    }

    const trimmedPhone = typeof phone === 'string' ? phone.trim() : '';
    if (!/^\d{10}$/.test(trimmedPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Phone number must be a 10-digit number.',
      });
    }

    if (!specialization || typeof specialization !== 'string' || !specialization.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Medical specialization is required.',
      });
    }

    const feeNum = Number(consultationFee);
    if (Number.isNaN(feeNum) || feeNum < 100 || feeNum > 5000) {
      return res.status(400).json({
        success: false,
        message: 'Consultation fee must be between 100 and 5000.',
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const trimmedName = name.trim();
    const trimmedSpec = specialization.trim();
    const initialAvailability = isAvailable !== undefined ? Boolean(isAvailable) : true;

    let createdUser = null;
    let createdDoctor = null;

    if (await supportsTransactions()) {
      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          const [u] = await User.create(
            [
              {
                name: trimmedName,
                email: normalizedEmail,
                password: hashedPassword,
                phone: trimmedPhone,
                role: 'doctor',
                isActive: true,
              },
            ],
            { session }
          );
          const [d] = await Doctor.create(
            [
              {
                userId: u._id,
                name: trimmedName,
                specialization: trimmedSpec,
                consultationFee: feeNum,
                isAvailable: initialAvailability,
                unavailableDates: [],
                unavailableLeaveNotes: [],
                isActive: true,
              },
            ],
            { session }
          );
          createdUser = u;
          createdDoctor = d;
        });
      } finally {
        await session.endSession();
      }
    } else {
      // Standalone MongoDB compensating rollback if Doctor creation fails after User creation
      createdUser = await User.create({
        name: trimmedName,
        email: normalizedEmail,
        password: hashedPassword,
        phone: trimmedPhone,
        role: 'doctor',
        isActive: true,
      });

      try {
        createdDoctor = await Doctor.create({
          userId: createdUser._id,
          name: trimmedName,
          specialization: trimmedSpec,
          consultationFee: feeNum,
          isAvailable: initialAvailability,
          unavailableDates: [],
          unavailableLeaveNotes: [],
          isActive: true,
        });
      } catch (err) {
        await User.findByIdAndDelete(createdUser._id).catch(() => {});
        throw err;
      }
    }

    appCache.del(DOCTORS_CACHE_KEY);

    const populated = await Doctor.findById(createdDoctor._id)
      .populate('userId', 'name email phone role isActive')
      .lean();

    return res.status(201).json({
      success: true,
      message: 'Doctor account created successfully.',
      doctor: formatDoctorRecord(populated),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/admin/doctors
 * Retrieves all doctors with linked user details, supporting optional search, filters, and pagination.
 */
async function getAllDoctors(req, res, next) {
  try {
    const { search, specialization, isAvailable, isActive, page, limit } = req.query || {};

    const query = {};
    if (specialization && specialization !== 'all') {
      query.specialization = new RegExp(`^${String(specialization).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    }
    if (isAvailable === 'true' || isAvailable === 'false') {
      query.isAvailable = isAvailable === 'true';
    }
    if (isActive === 'true') {
      query.isActive = { $ne: false };
    } else if (isActive === 'false') {
      query.isActive = false;
    }

    let docs = await Doctor.find(query)
      .populate('userId', 'name email phone role isActive')
      .sort({ createdAt: -1 })
      .lean();

    docs = docs.map(formatDoctorRecord);

    if (search && String(search).trim()) {
      const needle = String(search).trim().toLowerCase();
      docs = docs.filter(
        (d) =>
          String(d.name || '').toLowerCase().includes(needle) ||
          String(d.email || '').toLowerCase().includes(needle) ||
          String(d.specialization || '').toLowerCase().includes(needle)
      );
    }

    const total = docs.length;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Number(limit) > 0 ? Math.min(100, Number(limit)) : 0;

    const paginated =
      limitNum > 0 ? docs.slice((pageNum - 1) * limitNum, pageNum * limitNum) : docs;

    return res.status(200).json({
      success: true,
      count: paginated.length,
      total,
      page: pageNum,
      totalPages: limitNum > 0 ? Math.max(1, Math.ceil(total / limitNum)) : 1,
      doctors: paginated,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/admin/doctors/:id
 * Retrieves a specific doctor with linked account info.
 */
async function getDoctorById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid doctor id format.',
      });
    }

    const doctor = await Doctor.findById(id)
      .populate('userId', 'name email phone role isActive')
      .lean();

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    return res.status(200).json({
      success: true,
      doctor: formatDoctorRecord(doctor),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/admin/doctors/:id
 * Updates doctor name, specialization, consultationFee, isAvailable, phone, or active status.
 */
async function updateDoctor(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid doctor id format.',
      });
    }

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    const { name, specialization, consultationFee, isAvailable, phone, isActive } = req.body || {};
    const userUpdates = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Doctor name must be at least 2 characters.',
        });
      }
      doctor.name = name.trim();
      userUpdates.name = doctor.name;
    }

    if (specialization !== undefined) {
      if (typeof specialization !== 'string' || !specialization.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Specialization cannot be empty.',
        });
      }
      doctor.specialization = specialization.trim();
    }

    if (consultationFee !== undefined) {
      const feeNum = Number(consultationFee);
      if (Number.isNaN(feeNum) || feeNum < 100 || feeNum > 5000) {
        return res.status(400).json({
          success: false,
          message: 'Consultation fee must be between 100 and 5000.',
        });
      }
      doctor.consultationFee = feeNum;
    }

    if (isAvailable !== undefined) {
      doctor.isAvailable = Boolean(isAvailable);
    }

    if (isActive !== undefined) {
      const activeFlag = Boolean(isActive);
      doctor.isActive = activeFlag;
      userUpdates.isActive = activeFlag;
      if (!activeFlag) {
        doctor.isAvailable = false;
      }
    }

    if (phone !== undefined) {
      const trimmedPhone = String(phone).trim();
      if (!/^\d{10}$/.test(trimmedPhone)) {
        return res.status(400).json({
          success: false,
          message: 'Phone number must be a 10-digit number.',
        });
      }
      userUpdates.phone = trimmedPhone;
    }

    await doctor.save();

    if (Object.keys(userUpdates).length > 0 && doctor.userId) {
      await User.findByIdAndUpdate(doctor.userId, userUpdates, { runValidators: true });
    }

    appCache.del(DOCTORS_CACHE_KEY);

    const updated = await Doctor.findById(doctor._id)
      .populate('userId', 'name email phone role isActive')
      .lean();

    return res.status(200).json({
      success: true,
      message: 'Doctor details updated successfully.',
      doctor: formatDoctorRecord(updated),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/v1/admin/doctors/:id
 * Safely deactivates a doctor profile and linked user login without deleting appointment history.
 */
async function deactivateDoctor(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid doctor id format.',
      });
    }

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    doctor.isActive = false;
    doctor.isAvailable = false;
    await doctor.save();

    if (doctor.userId) {
      await User.findByIdAndUpdate(doctor.userId, { isActive: false });
    }

    appCache.del(DOCTORS_CACHE_KEY);

    const updated = await Doctor.findById(doctor._id)
      .populate('userId', 'name email phone role isActive')
      .lean();

    return res.status(200).json({
      success: true,
      message: 'Doctor account deactivated successfully.',
      doctor: formatDoctorRecord(updated),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/admin/stats
 * Returns clinic overview metrics and recent appointments for the Admin Dashboard.
 */
async function getDashboardStats(req, res, next) {
  try {
    const [
      totalPatients,
      totalDoctors,
      availableDoctors,
      unavailableDoctors,
      totalAppointments,
      recentAppointments,
    ] = await Promise.all([
      User.countDocuments({ role: 'patient' }),
      Doctor.countDocuments({ isActive: { $ne: false } }),
      Doctor.countDocuments({ isActive: { $ne: false }, isAvailable: true }),
      Doctor.countDocuments({ $or: [{ isAvailable: false }, { isActive: false }] }),
      Appointment.countDocuments({}),
      Appointment.find({})
        .populate('patientId', 'name email phone')
        .populate('doctorId', 'name specialization')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalPatients,
        totalDoctors,
        totalAppointments,
        availableDoctors,
        unavailableDoctors,
      },
      recentAppointments,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createDoctor,
  getAllDoctors,
  getDoctorById,
  updateDoctor,
  deactivateDoctor,
  getDashboardStats,
};
