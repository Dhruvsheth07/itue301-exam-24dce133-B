const path = require('path');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || process.argv[2] || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || process.argv[3] || '';
  const name = (process.env.ADMIN_NAME || 'MediSlot Administrator').trim();
  const phone = (process.env.ADMIN_PHONE || '9999999999').trim();

  if (!email || !password) {
    throw new Error(
      'Provide ADMIN_EMAIL and ADMIN_PASSWORD env vars (or pass <email> <password> CLI args).'
    );
  }

  await connectDB();

  const passwordHash = await bcrypt.hash(password, 10);
  const existing = await User.findOne({ email });

  if (existing) {
    existing.role = 'admin';
    existing.isActive = true;
    existing.password = passwordHash;
    await existing.save();
    console.log(`Updated existing user ${email} as admin.`);
  } else {
    await User.create({
      name,
      email,
      password: passwordHash,
      phone,
      role: 'admin',
      isActive: true,
    });
    console.log(`Created admin account ${email}.`);
  }
}

if (require.main === module) {
  seedAdmin()
    .then(async () => {
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Admin seed failed:', err.message);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });
}

module.exports = { seedAdmin };
