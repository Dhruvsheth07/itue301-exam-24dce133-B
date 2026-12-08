const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');

function isValidObjectId(id) {
  return typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id) && mongoose.Types.ObjectId.isValid(id);
}

/**
 * GET /api/v1/doctors
 * Public endpoint returning all clinic doctors and consultation fees.
 */
async function getDoctors(req, res, next) {
  try {
    const doctors = await Doctor.find({}).sort({ name: 1 });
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
 * Doctor-only endpoint to toggle a doctor's isAvailable status.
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

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDoctors,
  toggleAvailability,
};
