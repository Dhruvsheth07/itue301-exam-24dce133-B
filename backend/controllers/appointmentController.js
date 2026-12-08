const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const generateAppointmentNo = require('../utils/generateAppointmentNo');
const appointmentEvents = require('../events/appointmentEvents');

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

function isValidObjectId(id) {
  return typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id) && mongoose.Types.ObjectId.isValid(id);
}

/**
 * POST /api/v1/appointments
 * Books an appointment following availability, conflict, and server-side fee calculation rules.
 */
async function bookAppointment(req, res, next) {
  try {
    const { doctorId, date, timeSlot, visitType } = req.body;

    // 1-3. Verify doctor exists, is active, and is globally available
    const doctor = await Doctor.findById(doctorId);
    if (!doctor || doctor.isActive === false || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor does not exist or is currently unavailable.',
      });
    }

    // Store appointment dates at midnight UTC
    const appointmentDate = new Date(`${date}T00:00:00.000Z`);

    // 3b. Check doctor date-specific unavailableDates
    const isDateUnavailable =
      Array.isArray(doctor.unavailableDates) &&
      doctor.unavailableDates.some((d) => new Date(d).toISOString().slice(0, 10) === date);

    if (isDateUnavailable) {
      return res.status(400).json({
        success: false,
        message: 'This doctor is unavailable on the selected date.',
      });
    }

    // 4-6. Check slot occupation while ignoring cancelled appointments
    const existingAppointment = await Appointment.findOne({
      doctorId,
      date: appointmentDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingAppointment) {
      return res.status(409).json({
        success: false,
        message: 'Selected time slot is already booked for this doctor.',
      });
    }

    // 7-10. Compute fee strictly on the server (ignore any client-sent fee)
    const rawFee =
      visitType === 'video' ? doctor.consultationFee * 0.8 : doctor.consultationFee;
    const fee = Math.round(rawFee);

    // 11-13. Generate unique appointmentNo, save, and return HTTP 201
    let appointmentNo = generateAppointmentNo();
    while (await Appointment.exists({ appointmentNo })) {
      appointmentNo = generateAppointmentNo();
    }

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId: doctor._id,
      date: appointmentDate,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    await appointment.populate('doctorId', 'name specialization');

    // Emit asynchronous reminder event without delaying the HTTP 201 response
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date,
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      appointmentNo: appointment.appointmentNo,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/appointments/my
 * Returns logged-in patient's appointments sorted newest first with populated doctor details.
 */
async function getMyAppointments(req, res, next) {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization')
      .sort({ date: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Cancels an appointment owned by the authenticated user if status is 'booked'.
 */
async function cancelAppointment(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment id format.',
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    // Enforce doctor ownership when the authenticated user has a linked Doctor profile
    const loggedInDoctor = await Doctor.findOne({ userId: req.user.id }).lean();
    if (loggedInDoctor && String(appointment.doctorId) !== String(loggedInDoctor._id)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only update appointments assigned to you.',
      });
    }

    if (String(appointment.patientId) !== String(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Only booked appointments can be cancelled (current status: '${appointment.status}').`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/appointments/:id/status
 * Doctor-only sequential status transition:
 * booked -> checked-in -> in-consultation -> completed.
 */
async function updateAppointmentStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment id format.',
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    // Enforce doctor ownership when the authenticated user has a linked Doctor profile
    const loggedInDoctor = await Doctor.findOne({ userId: req.user.id }).lean();
    if (loggedInDoctor && String(appointment.doctorId) !== String(loggedInDoctor._id)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only update appointments assigned to you.',
      });
    }

    const allowedNext = NEXT_STATUS[appointment.status];
    if (!allowedNext) {
      return res.status(400).json({
        success: false,
        message: `Appointment cannot transition further from '${appointment.status}'.`,
      });
    }

    const requestedStatus = req.body?.status;
    if (!requestedStatus || requestedStatus !== allowedNext) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition. Expected '${allowedNext}' after '${appointment.status}'.`,
      });
    }

    appointment.status = allowedNext;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    await appointment.populate('patientId', 'name email phone');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
