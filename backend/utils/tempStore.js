const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

// Temporary in-memory store for Task 3 REST API verification prior to Task 4 MongoDB integration.
const doctors = [
  {
    _id: '675000000000000000000101',
    name: 'Dr. Meera Shah',
    specialization: 'General Physician',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    _id: '675000000000000000000102',
    name: 'Dr. Aarav Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    _id: '675000000000000000000103',
    name: 'Dr. Ananya Rao',
    specialization: 'Dermatology',
    consultationFee: 600,
    isAvailable: true,
  },
];

const users = [];
const appointments = [];
let appointmentCounter = 1;

if (process.env.SEED_DOCTOR_EMAIL && process.env.SEED_DOCTOR_PASSWORD) {
  users.push({
    _id: new mongoose.Types.ObjectId().toString(),
    name: 'Dr. Meera Shah',
    email: process.env.SEED_DOCTOR_EMAIL.trim().toLowerCase(),
    passwordHash: bcrypt.hashSync(process.env.SEED_DOCTOR_PASSWORD, 10),
    role: 'doctor',
    createdAt: new Date().toISOString(),
  });
}

function nextAppointmentNo() {
  const year = new Date().getFullYear();
  const seq = String(appointmentCounter++).padStart(4, '0');
  return `MS-${year}-${seq}`;
}

module.exports = {
  users,
  doctors,
  appointments,
  nextAppointmentNo,
};
