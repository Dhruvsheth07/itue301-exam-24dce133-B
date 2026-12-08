const crypto = require('crypto');

/**
 * Generates a unique human-readable appointment number, e.g. MS-2026-4F9A1C.
 */
function generateAppointmentNo() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `MS-${year}-${suffix}`;
}

module.exports = generateAppointmentNo;
