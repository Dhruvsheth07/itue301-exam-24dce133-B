const crypto = require('crypto');
const path = require('path');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Appointment = require('../models/Appointment');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

function toDoctorSlugEmail(name, index) {
  const slug = String(name || `doctor${index}`)
    .toLowerCase()
    .replace(/^dr\.?\s*/i, '')
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  return `${slug || `doctor${index}`}@medislot.local`;
}

/**
 * Links any legacy Doctor documents without userId to corresponding doctor User documents,
 * initializes unavailableDates, and ensures schema indexes are synced cleanly.
 */
async function migrateDoctors() {
  const doctorColl = mongoose.connection.collection('Doctor');
  const legacyDoctors = await doctorColl
    .find({ $or: [{ userId: { $exists: false } }, { userId: null }] })
    .toArray();

  // Collect doctor-role users that are not yet linked to any Doctor profile
  const linkedDoctorIds = await doctorColl.distinct('userId', { userId: { $ne: null } });
  const linkedIdSet = new Set(linkedDoctorIds.map((id) => String(id)));

  const unlinkedDoctorUsers = await User.find({
    role: 'doctor',
    _id: { $nin: Array.from(linkedIdSet) },
  }).sort({ createdAt: 1 });

  let migratedCount = 0;

  for (let i = 0; i < legacyDoctors.length; i += 1) {
    const doc = legacyDoctors[i];
    let linkedUser = null;

    // Prefer linking an existing unlinked doctor-role user first (so manually promoted doctor logins stay mapped)
    if (unlinkedDoctorUsers.length > 0) {
      linkedUser = unlinkedDoctorUsers.shift();
    } else {
      const generatedEmail = toDoctorSlugEmail(doc.name, i + 1);
      linkedUser = await User.findOne({ email: generatedEmail });

      if (!linkedUser) {
        const rawPassword =
          process.env.MIGRATION_DOCTOR_PASSWORD || crypto.randomBytes(12).toString('hex');
        const passwordHash = await bcrypt.hash(rawPassword, 10);
        const phoneSuffix = String(10000000 + i).slice(-8);

        linkedUser = await User.create({
          name: doc.name,
          email: generatedEmail,
          password: passwordHash,
          phone: `98${phoneSuffix}`,
          role: 'doctor',
          isActive: doc.isActive !== false,
        });
      }
    }

    await doctorColl.updateOne(
      { _id: doc._id },
      {
        $set: {
          userId: linkedUser._id,
          unavailableDates: Array.isArray(doc.unavailableDates) ? doc.unavailableDates : [],
          unavailableLeaveNotes: Array.isArray(doc.unavailableLeaveNotes)
            ? doc.unavailableLeaveNotes
            : [],
          isActive: doc.isActive !== false,
        },
      }
    );
    migratedCount += 1;
  }

  // Ensure all Doctor docs have array defaults initialized
  await doctorColl.updateMany(
    { unavailableDates: { $exists: false } },
    { $set: { unavailableDates: [] } }
  );
  await doctorColl.updateMany(
    { unavailableLeaveNotes: { $exists: false } },
    { $set: { unavailableLeaveNotes: [] } }
  );
  await doctorColl.updateMany(
    { isActive: { $exists: false } },
    { $set: { isActive: true } }
  );

  // Sync unique userId and appointment indexes now that legacy doctors have valid userIds
  await User.syncIndexes();
  await Doctor.syncIndexes();
  await Appointment.syncIndexes();

  return { migratedCount };
}

if (require.main === module) {
  connectDB()
    .then(() => migrateDoctors())
    .then(async (result) => {
      console.log(`Doctor migration complete. Linked legacy doctors: ${result.migratedCount}`);
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Migration failed:', err.message);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });
}

module.exports = { migrateDoctors };
