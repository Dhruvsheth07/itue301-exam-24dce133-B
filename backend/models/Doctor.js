const mongoose = require('mongoose');

// Doctor Schema definition
const doctorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Doctor name is required']
  },
  email: {
    type: String
  },
  specialisation: {
    type: String,
    required: [true, 'Specialisation is required']
  },
  available: {
    type: Boolean,
    default: true
  },
  bookedSlots: [
    {
      date: {
        type: String,
        required: true
      },
      timeSlot: {
        type: String,
        required: true
      }
    }
  ]
}, {
  timestamps: true
});

module.exports = mongoose.model('Doctor', doctorSchema);
