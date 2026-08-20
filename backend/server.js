const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');

// Load environment variables from backend/.env or root .env
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const Patient = require('./models/Patient');
const Doctor = require('./models/Doctor');
const Appointment = require('./models/Appointment');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend communication
app.use(cors());

// Parse JSON request bodies
app.use(express.json());

// ==========================================
// TASK 3: REQUEST LOGGER MIDDLEWARE
// Format: [METHOD] [PATH] [TIMESTAMP]
// Example: [GET] /api/v1/doctors [2026-08-20T10:15:20.000Z]
// ==========================================
const requestLogger = (req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${req.method}] ${req.originalUrl || req.url} [${timestamp}]`);
  next();
};

// Apply requestLogger globally
app.use(requestLogger);

// ==========================================
// IN-MEMORY DATA ARRAYS (For Task 3 & 4 Exam Flow)
// ==========================================
let doctors = [
  {
    id: 1,
    name: 'Dr. Raj Patel',
    email: 'raj@example.com',
    specialisation: 'Cardiology',
    available: true
  },
  {
    id: 2,
    name: 'Dr. Neha Shah',
    email: 'neha@example.com',
    specialisation: 'Dermatology',
    available: true
  },
  {
    id: 3,
    name: 'Dr. Amit Mehta',
    email: 'amit@example.com',
    specialisation: 'Orthopedics',
    available: true
  },
  {
    id: 4,
    name: 'Dr. Priya Desai',
    email: 'priya@example.com',
    specialisation: 'Pediatrics',
    available: false
  },
  {
    id: 5,
    name: 'Dr. Rahul Joshi',
    email: 'rahul@example.com',
    specialisation: 'General Medicine',
    available: true
  }
];

let appointments = [
  {
    id: 1,
    patientName: 'Dhruv Sheth',
    doctorName: 'Dr. Raj Patel',
    date: '2026-08-20',
    timeSlot: '10:00 AM - 10:30 AM',
    status: 'confirmed'
  },
  {
    id: 2,
    patientName: 'Alice Smith',
    doctorName: 'Dr. Neha Shah',
    date: '2026-08-22',
    timeSlot: '02:30 PM - 03:00 PM',
    status: 'pending'
  },
  {
    id: 3,
    patientName: 'David Brown',
    doctorName: 'Dr. Amit Mehta',
    date: '2026-08-24',
    timeSlot: '11:00 AM - 11:30 AM',
    status: 'cancelled'
  }
];

// ==========================================
// TASK 3 & 4 REST API ENDPOINTS (In-Memory Flow)
// ==========================================

// Health Check / API Home
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'MedCare Plus - Hospital Appointment System API is running'
  });
});

// GET /api/v1/doctors - Return all doctors from in-memory array (Status 200)
app.get('/api/v1/doctors', (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      count: doctors.length,
      data: doctors
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/appointments - Return all in-memory appointments (Status 200)
app.get('/api/v1/appointments', (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/appointments - Create in-memory appointment (Status 201)
app.post('/api/v1/appointments', (req, res, next) => {
  try {
    const { patientName, doctorName, date, timeSlot, status } = req.body;

    if (!patientName || !doctorName || !date || !timeSlot) {
      const err = new Error('Please provide patientName, doctorName, date, and timeSlot');
      err.status = 400;
      return next(err);
    }

    const newAppointment = {
      id: appointments.length + 1,
      patientName,
      doctorName,
      date,
      timeSlot,
      status: status || 'pending'
    };

    appointments.push(newAppointment);

    res.status(201).json({
      success: true,
      message: 'Appointment created successfully',
      data: newAppointment
    });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// MONGODB DATABASE PERSISTED FLOW
// ==========================================

// GET /api/v1/db/doctors - Return all doctors from MongoDB
app.get('/api/v1/db/doctors', async (req, res, next) => {
  try {
    const dbDoctors = await Doctor.find().sort({ createdAt: 1 });
    res.status(200).json({
      success: true,
      count: dbDoctors.length,
      data: dbDoctors
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/db/appointments - Complete MongoDB-Persisted Booking Flow
app.post('/api/v1/db/appointments', async (req, res, next) => {
  try {
    const { patient, doctorId, date, timeSlot, reason } = req.body;

    // Validate request structure
    if (!patient || !doctorId || !date || !timeSlot) {
      return res.status(400).json({
        success: false,
        message: 'Patient details, doctorId, date, and timeSlot are required'
      });
    }

    const { name, email, phone, bloodGroup, age } = patient;

    // Validate Patient Fields
    if (!name || !email || !phone || !bloodGroup || age === undefined || age === '') {
      return res.status(400).json({
        success: false,
        message: 'Patient name, email, phone, blood group, and age are all required'
      });
    }

    const allowedBloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    if (!allowedBloodGroups.includes(bloodGroup)) {
      return res.status(400).json({
        success: false,
        message: `Invalid blood group. Allowed values: ${allowedBloodGroups.join(', ')}`
      });
    }

    const parsedAge = Number(age);
    if (isNaN(parsedAge) || parsedAge <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Age must be a valid positive number'
      });
    }

    if (reason && reason.length > 300) {
      return res.status(400).json({
        success: false,
        message: 'Reason cannot exceed 300 characters'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(doctorId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid doctor ID format'
      });
    }

    // Step 1: Create or Reuse Patient
    let patientDoc = await Patient.findOne({ email: email.trim().toLowerCase() });
    if (!patientDoc) {
      patientDoc = await Patient.create({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        bloodGroup,
        age: parsedAge
      });
    } else {
      // Update patient contact details if necessary
      patientDoc.name = name.trim();
      patientDoc.phone = phone.trim();
      patientDoc.bloodGroup = bloodGroup;
      patientDoc.age = parsedAge;
      await patientDoc.save();
    }

    // Step 2: Find Selected Doctor
    const doctorDoc = await Doctor.findById(doctorId);
    if (!doctorDoc) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    // Step 3: Check Doctor Time Slot Availability (Prevent Double Booking)
    const isSlotBooked = doctorDoc.bookedSlots.some(
      (slot) => slot.date === date && slot.timeSlot === timeSlot
    );

    if (isSlotBooked) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor'
      });
    }

    // Step 4: Update Doctor's Booked Slots in MongoDB
    doctorDoc.bookedSlots.push({ date, timeSlot });
    await doctorDoc.save();

    // Step 5: Create Appointment Document in MongoDB
    const appointmentDoc = await Appointment.create({
      patientId: patientDoc._id,
      doctorId: doctorDoc._id,
      date,
      timeSlot,
      status: 'pending',
      reason: reason ? reason.trim() : ''
    });

    // Step 6: Return Structured Success Response
    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      appointment: {
        id: appointmentDoc._id,
        patientId: patientDoc._id,
        doctorId: doctorDoc._id,
        patientName: patientDoc.name,
        doctorName: doctorDoc.name,
        date: appointmentDoc.date,
        timeSlot: appointmentDoc.timeSlot,
        status: appointmentDoc.status,
        reason: appointmentDoc.reason
      }
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const errorMsg = Object.values(error.errors).map((e) => e.message).join(', ');
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: errorMsg
      });
    }
    next(error);
  }
});

// GET /api/v1/db/appointments - Return all MongoDB appointments with populated details
app.get('/api/v1/db/appointments', async (req, res, next) => {
  try {
    const dbAppointments = await Appointment.find()
      .populate('patientId', 'name email phone bloodGroup age')
      .populate('doctorId', 'name specialisation available')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: dbAppointments.length,
      data: dbAppointments
    });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// TASK 5: MONGOOSE VALIDATION DEMO ENDPOINT
// ==========================================
app.get('/api/v1/demo/validation-failure', (req, res, next) => {
  try {
    const invalidPatient = new Patient({
      name: 'Test Patient',
      email: 'invalid@example.com',
      bloodGroup: 'Z+' // Invalid blood group
    });

    const validationError = invalidPatient.validateSync();

    if (validationError) {
      const errorMsg = Object.values(validationError.errors).map((e) => e.message).join(', ');
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: errorMsg
      });
    }

    res.status(200).json({ success: true, message: 'Valid' });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// GLOBAL ERROR HANDLING MIDDLEWARE
// MUST be the last middleware
// Returns structured JSON without exposing raw error stack
// ==========================================
app.use((err, req, res, next) => {
  const statusCode = err.status || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error'
  });
});

// ==========================================
// SEED INITIAL DOCTORS INTO MONGODB
// ==========================================
async function seedInitialDoctors() {
  try {
    const initialDoctors = [
      {
        name: 'Dr. Raj Patel',
        email: 'raj@example.com',
        specialisation: 'Cardiology',
        available: true,
        bookedSlots: []
      },
      {
        name: 'Dr. Neha Shah',
        email: 'neha@example.com',
        specialisation: 'Dermatology',
        available: true,
        bookedSlots: []
      },
      {
        name: 'Dr. Amit Mehta',
        email: 'amit@example.com',
        specialisation: 'Orthopedics',
        available: true,
        bookedSlots: []
      },
      {
        name: 'Dr. Priya Desai',
        email: 'priya@example.com',
        specialisation: 'Pediatrics',
        available: true,
        bookedSlots: []
      },
      {
        name: 'Dr. Rahul Joshi',
        email: 'rahul@example.com',
        specialisation: 'General Medicine',
        available: true,
        bookedSlots: []
      }
    ];

    for (const doc of initialDoctors) {
      const exists = await Doctor.findOne({ name: doc.name });
      if (!exists) {
        await Doctor.create(doc);
      }
    }
  } catch (err) {
    console.error('Doctor seeding error:', err.message);
  }
}

// Connect to MongoDB & Seed Doctors
const mongoUri = process.env.MONGO_URI;
if (mongoUri && mongoUri !== 'your_mongodb_connection_string') {
  mongoose.connect(mongoUri)
    .then(async () => {
      console.log('MongoDB connected successfully');
      await seedInitialDoctors();
    })
    .catch((err) => console.error('MongoDB connection error:', err.message));
}

// Start Express Server
app.listen(PORT, () => {
  console.log(`Hospital Backend Server is running on port ${PORT}`);
});