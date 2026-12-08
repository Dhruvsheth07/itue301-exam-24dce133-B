const express = require('express');
const {
  getDoctors,
  toggleAvailability,
  getMyProfile,
  getMyDoctorAppointments,
  getMyAvailability,
  updateMyAvailability,
  addUnavailableDate,
  removeUnavailableDate,
} = require('../controllers/doctorController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

// Public doctor listing
router.get('/', getDoctors);

// Authenticated doctor self-management routes (must precede /:id)
router.get('/me', authGuard, authorize('doctor'), getMyProfile);
router.get('/me/appointments', authGuard, authorize('doctor'), getMyDoctorAppointments);
router.get('/me/availability', authGuard, authorize('doctor'), getMyAvailability);
router.patch('/me/availability', authGuard, authorize('doctor'), updateMyAvailability);
router.post('/me/unavailable-dates', authGuard, authorize('doctor'), addUnavailableDate);
router.delete('/me/unavailable-dates/:date', authGuard, authorize('doctor'), removeUnavailableDate);

// Preserved Task 3/5 endpoint with ownership enforcement
router.patch('/:id', authGuard, authorize('doctor'), toggleAvailability);

module.exports = router;
