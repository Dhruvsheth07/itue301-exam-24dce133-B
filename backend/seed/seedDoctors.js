const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const SEED_DOCTORS = [
  {
    name: 'Dr. Meera Shah',
    specialization: 'General Physician',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Ananya Rao',
    specialization: 'Dermatology',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Desai',
    specialization: 'Orthopedics',
    consultationFee: 700,
    isAvailable: false,
  },
];

async function seedDoctors() {
  await connectDB();

  for (const doc of SEED_DOCTORS) {
    await Doctor.findOneAndUpdate(
      { name: doc.name, specialization: doc.specialization },
      { $setOnInsert: doc },
      { upsert: true, new: true }
    );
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
