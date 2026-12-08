const mongoose = require('mongoose');

const ALLOWED_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const ALLOWED_VISIT_TYPES = ['in-person', 'video'];

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses YYYY-MM-DD (or ISO string starting with YYYY-MM-DD) strictly and checks calendar validity.
 */
function parseDateOnly(rawDate) {
  if (!rawDate) return null;

  const str = String(rawDate).trim();
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T)/);
  if (match) {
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

  return null;
}

/**
 * Validates appointment request body before database access:
 * doctor ObjectId, valid non-past date, allowed time slot, and allowed visit type.
 */
function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (
    !doctorId ||
    typeof doctorId !== 'string' ||
    !/^[0-9a-fA-F]{24}$/.test(doctorId) ||
    !mongoose.Types.ObjectId.isValid(doctorId)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Valid doctorId ObjectId is required.',
    });
  }

  const normalizedDate = parseDateOnly(date);
  if (!normalizedDate) {
    return res.status(400).json({
      success: false,
      message: 'Valid appointment date in YYYY-MM-DD format is required.',
    });
  }

  if (normalizedDate < getTodayDateString()) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past.',
    });
  }

  if (!timeSlot || !ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `Invalid timeSlot. Allowed slots: ${ALLOWED_SLOTS.join(', ')}.`,
    });
  }

  if (!visitType || !ALLOWED_VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: "Invalid visitType. Allowed values: 'in-person' or 'video'.",
    });
  }

  req.body.date = normalizedDate;
  return next();
}

module.exports = validateAppointment;
