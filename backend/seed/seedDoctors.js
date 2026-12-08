const crypto = require('crypto');
const path = require('path');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const { migrateDoctors } = require('./migrateDoctors');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const SEED_DOCTORS = [
  {
    name: 'Dr. Meera Shah',
    email: 'meera.shah@medislot.local',
    phone: '9876543101',
    specialization: 'General Physician',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Aarav Mehta',
    email: 'aarav.mehta@medislot.local',
    phone: '9876543102',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Ananya Rao',
    email: 'ananya.rao@medislot.local',
    phone: '9876543103',
    specialization: 'Dermatology',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Desai',
    email: 'vikram.desai@medislot.local',
    phone: '9876543104',
    specialization: 'Orthopedics',
    consultationFee: 700,
    isAvailable: false,
  },
];

async function seedDoctors() {
  await connectDB();

  // First safely migrate any legacy Doctor documents that do not yet have userId
  await migrateDoctors();

  for (const doc of SEED_DOCTORS) {
    const existingDoctor = await Doctor.findOne({
      name: doc.name,
      specialization: doc.specialization,
    });

    if (existingDoctor) {
      continue;
    }

    let user = await User.findOne({ email: doc.email });
    if (!user) {
      const rawPassword =
        process.env.SEED_DOCTOR_PASSWORD || crypto.randomBytes(12).toString('hex');
      const passwordHash = await bcrypt.hash(rawPassword, 10);

      user = await User.create({
        name: doc.name,
        email: doc.email,
        password: passwordHash,
        phone: doc.phone,
        role: 'doctor',
        isActive: true,
      });
    }

    await Doctor.create({
      userId: user._id,
      name: doc.name,
      specialization: doc.specialization,
      consultationFee: doc.consultationFee,
      isAvailable: doc.isAvailable,
      unavailableDates: [],
      unavailableLeaveNotes: [],
      isActive: true,
    });
  }

  const total = await Doctor.countDocuments();
  console.log(`Seeded doctors successfully. Total doctors in Doctor collection: ${total}`);
}

if (require.main === module) {
  seedDoctors()
    .then(async () => {
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Doctor seeding failed:', err.message);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });
}

module.exports = { seedDoctors, SEED_DOCTORS };
