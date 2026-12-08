const express = require('express');
const {
  createDoctor,
  getAllDoctors,
  getDoctorById,
  updateDoctor,
  deactivateDoctor,
  getDashboardStats,
} = require('../controllers/adminController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

// Protect all admin routes with JWT authentication and admin-only role authorization
router.use(authGuard, authorize('admin'));

router.get('/stats', getDashboardStats);
router.post('/doctors', createDoctor);
router.get('/doctors', getAllDoctors);
router.get('/doctors/:id', getDoctorById);
router.patch('/doctors/:id', updateDoctor);
router.delete('/doctors/:id', deactivateDoctor);

module.exports = router;
