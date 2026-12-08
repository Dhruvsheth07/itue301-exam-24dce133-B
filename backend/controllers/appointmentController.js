const mongoose = require('mongoose');
const store = require('../utils/tempStore');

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
 * Patient-only endpoint to book an appointment after validation middleware passes.
 */
async function bookAppointment(req, res, next) {
  try {
    const { doctorId, date, timeSlot, visitType } = req.body;

    const doctor = store.doctors.find((doc) => String(doc._id) === String(doctorId));
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Selected doctor was not found.',
      });
    }

    if (doctor.isAvailable === false) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor is currently unavailable.',
      });
    }

    const conflict = store.appointments.find(
      (appt) =>
        String(appt.doctorId) === String(doctorId) &&
        appt.date === date &&
        appt.timeSlot === timeSlot &&
        appt.status !== 'cancelled'
    );

    if (conflict) {
      return res.status(409).json({
        success: false,
        message: 'Selected time slot is already booked for this doctor.',
      });
    }

    const fee = Math.round(
      visitType === 'video' ? doctor.consultationFee * 0.8 : doctor.consultationFee
    );

    const appointment = {
      _id: new mongoose.Types.ObjectId().toString(),
      appointmentNo: store.nextAppointmentNo(),
      patientId: String(req.user.id),
      doctorId: String(doctor._id),
      doctorName: doctor.name,
      date,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
      createdAt: new Date().toISOString(),
    };

    store.appointments.push(appointment);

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
 * Patient-only endpoint returning all appointments for the logged-in patient.
 */
async function getMyAppointments(req, res, next) {
  try {
    const myAppointments = store.appointments
      .filter((appt) => String(appt.patientId) === String(req.user.id))
      .slice()
      .reverse();

    return res.status(200).json({
      success: true,
      count: myAppointments.length,
      appointments: myAppointments,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Cancels an appointment if the authenticated user is the owner and status is 'booked'.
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

    const appointment = store.appointments.find((appt) => String(appt._id) === String(id));
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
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
        message: `Cannot cancel an appointment with status '${appointment.status}'.`,
      });
    }

    appointment.status = 'cancelled';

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
 * Doctor-only endpoint to update appointment status sequentially:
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

    const appointment = store.appointments.find((appt) => String(appt._id) === String(id));
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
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
    if (requestedStatus !== undefined && requestedStatus !== allowedNext) {
      return res.status(400).json({
        success: false,
        message: `Invalid sequential transition. Expected '${allowedNext}' after '${appointment.status}'.`,
      });
    }

    appointment.status = allowedNext;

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
