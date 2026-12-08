const mongoose = require('mongoose');

const leaveNoteSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      default: 'Unavailable',
    },
  },
  { _id: false }
);

const doctorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Linked user reference is required'],
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Doctor name is required'],
      trim: true,
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required'],
      trim: true,
    },
    consultationFee: {
      type: Number,
      required: [true, 'Consultation fee is required'],
      min: [100, 'Consultation fee must be at least 100'],
      max: [5000, 'Consultation fee cannot exceed 5000'],
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    unavailableDates: {
      type: [Date],
      default: [],
    },
    unavailableLeaveNotes: {
      type: [leaveNoteSchema],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'Doctor',
  }
);

module.exports = mongoose.model('Doctor', doctorSchema, 'Doctor');
