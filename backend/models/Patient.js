const mongoose = require('mongoose');

// Patient Schema definition
const patientSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Patient name is required']
  },
  email: {
    type: String,
    required: [true, 'Patient email is required'],
    unique: true
  },
  phone: {
    type: String
  },
  bloodGroup: {
    type: String,
    enum: {
      values: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      message: 'Invalid blood group: {VALUE}. Allowed: A+, A-, B+, B-, AB+, AB-, O+, O-'
    }
  },
  age: {
    type: Number
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Patient', patientSchema);
