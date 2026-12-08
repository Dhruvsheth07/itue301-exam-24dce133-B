const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const { appCache, DOCTORS_CACHE_KEY } = require('../utils/cache');

function isValidObjectId(id) {
  return typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id) && mongoose.Types.ObjectId.isValid(id);
}

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateOnly(rawDate) {
  if (!rawDate) return null;
  const str = String(rawDate).trim();
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T)/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() + 1 === month &&
    check.getUTCDate() === day
  ) {
    return `${match[1]}-${match[2]}-${match[3]}`;
  }
  return null;
}

/**
 * GET /api/v1/doctors
 * Public endpoint returning active doctors with node-cache (TTL 60s) and X-Cache HIT/MISS header.
 */
async function getDoctors(req, res, next) {
  try {
    const cachedDoctors = appCache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        count: cachedDoctors.length,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find({ isActive: { $ne: false } }).sort({ name: 1 }).lean();
    appCache.set(DOCTORS_CACHE_KEY, doctors);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      count: doctors.length,
      doctors,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/doctors/:id
 * Doctor-only endpoint to toggle availability and invalidate the doctors cache.
 * Enforces ownership so a doctor cannot modify another doctor's availability.
 */
async function toggleAvailability(req, res, next) {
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

    if (doctor.userId && String(doctor.userId) !== String(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you cannot modify another doctor's availability.",
      });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    // Invalidate doctors:all cache so the next GET returns MISS
    appCache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/doctors/me
 * Returns only the currently authenticated doctor's profile.
 */
async function getMyProfile(req, res, next) {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id })
      .populate('userId', 'name email phone role isActive')
      .lean();

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found for this account.',
      });
    }

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/doctors/me/appointments
 * Returns appointments belonging only to the logged-in doctor plus dashboard summary counts.
 */
async function getMyDoctorAppointments(req, res, next) {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id }).lean();
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found for this account.',
      });
    }

    const appointments = await Appointment.find({ doctorId: doctor._id })
      .populate('patientId', 'name email phone')
      .sort({ date: -1, timeSlot: 1, createdAt: -1 })
      .lean();

    const todayStr = getTodayDateString();
    const totalAppointments = appointments.length;
    const todayAppointments = appointments.filter(
      (a) =>
        new Date(a.date).toISOString().slice(0, 10) === todayStr && a.status !== 'cancelled'
    ).length;
    const upcomingAppointments = appointments.filter(
      (a) =>
        new Date(a.date).toISOString().slice(0, 10) >= todayStr &&
        a.status !== 'cancelled' &&
        a.status !== 'completed'
    ).length;

    return res.status(200).json({
      success: true,
      doctor,
      summary: {
        totalAppointments,
        todayAppointments,
        upcomingAppointments,
      },
      appointments,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/doctors/me/availability
 * Returns logged-in doctor's global availability and unavailable dates.
 */
async function getMyAvailability(req, res, next) {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id }).lean();
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found for this account.',
      });
    }

    return res.status(200).json({
      success: true,
      isAvailable: doctor.isAvailable,
      unavailableDates: doctor.unavailableDates || [],
      unavailableLeaveNotes: doctor.unavailableLeaveNotes || [],
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/doctors/me/availability
 * Updates logged-in doctor's global availability.
 */
async function updateMyAvailability(req, res, next) {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found for this account.',
      });
    }

    if (req.body && req.body.isAvailable !== undefined) {
      doctor.isAvailable = Boolean(req.body.isAvailable);
    } else {
      doctor.isAvailable = !doctor.isAvailable;
    }

    await doctor.save();
    appCache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      isAvailable: doctor.isAvailable,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/v1/doctors/me/unavailable-dates
 * Marks a specific future/current date (UTC midnight) unavailable for the logged-in doctor.
 * Checks for existing active appointments on that date and warns before saving if any exist.
 */
async function addUnavailableDate(req, res, next) {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found for this account.',
      });
    }

    const { date, reason, confirm } = req.body || {};
    const normalizedDate = parseDateOnly(date);
    if (!normalizedDate) {
      return res.status(400).json({
        success: false,
        message: 'Valid date in YYYY-MM-DD format is required.',
      });
    }

    if (normalizedDate < getTodayDateString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot mark a past date as unavailable.',
      });
    }

    const targetDate = new Date(`${normalizedDate}T00:00:00.000Z`);

    const alreadyMarked = (doctor.unavailableDates || []).some(
      (d) => new Date(d).toISOString().slice(0, 10) === normalizedDate
    );
    if (alreadyMarked) {
      return res.status(409).json({
        success: false,
        message: 'Selected date is already marked as unavailable.',
      });
    }

    // Check existing active appointments on that date without cancelling them
    const existingAppointments = await Appointment.find({
      doctorId: doctor._id,
      date: targetDate,
      status: { $in: ['booked', 'checked-in', 'in-consultation'] },
    })
      .select('appointmentNo timeSlot status')
      .lean();

    if (existingAppointments.length > 0 && confirm !== true) {
      return res.status(409).json({
        success: false,
        requiresConfirmation: true,
        existingAppointmentsCount: existingAppointments.length,
        existingAppointments,
        message: `You have ${existingAppointments.length} active appointment(s) on this date. Existing appointments will NOT be cancelled. Confirm to mark this date unavailable for new bookings.`,
      });
    }

    doctor.unavailableDates.push(targetDate);
    doctor.unavailableDates.sort((a, b) => new Date(a) - new Date(b));

    doctor.unavailableLeaveNotes = (doctor.unavailableLeaveNotes || []).filter(
      (n) => new Date(n.date).toISOString().slice(0, 10) !== normalizedDate
    );
    doctor.unavailableLeaveNotes.push({
      date: targetDate,
      reason: typeof reason === 'string' && reason.trim() ? reason.trim() : 'Personal Leave',
    });

    await doctor.save();
    appCache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: 'Date marked as unavailable.',
      unavailableDates: doctor.unavailableDates,
      unavailableLeaveNotes: doctor.unavailableLeaveNotes,
      existingAppointmentsWarning:
        existingAppointments.length > 0
          ? `${existingAppointments.length} existing appointment(s) on this date remain active and were not cancelled.`
          : null,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/v1/doctors/me/unavailable-dates/:date
 * Removes a date from the logged-in doctor's unavailableDates to restore availability.
 */
async function removeUnavailableDate(req, res, next) {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found for this account.',
      });
    }

    const normalizedDate = parseDateOnly(req.params.date);
    if (!normalizedDate) {
      return res.status(400).json({
        success: false,
        message: 'Valid date in YYYY-MM-DD format is required.',
      });
    }

    const beforeLength = (doctor.unavailableDates || []).length;
    doctor.unavailableDates = (doctor.unavailableDates || []).filter(
      (d) => new Date(d).toISOString().slice(0, 10) !== normalizedDate
    );
    doctor.unavailableLeaveNotes = (doctor.unavailableLeaveNotes || []).filter(
      (n) => new Date(n.date).toISOString().slice(0, 10) !== normalizedDate
    );

    if (doctor.unavailableDates.length === beforeLength) {
      return res.status(404).json({
        success: false,
        message: 'Specified date was not marked unavailable.',
      });
    }

    await doctor.save();
    appCache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: 'Date availability restored.',
      unavailableDates: doctor.unavailableDates,
      unavailableLeaveNotes: doctor.unavailableLeaveNotes,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDoctors,
  toggleAvailability,
  getMyProfile,
  getMyDoctorAppointments,
  getMyAvailability,
  updateMyAvailability,
  addUnavailableDate,
  removeUnavailableDate,
};
