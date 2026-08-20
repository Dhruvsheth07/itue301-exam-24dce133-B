import React, { useState, useEffect } from 'react';
import AppointmentCard from '../../components/AppointmentCard';

/**
 * Task 2 & MongoDB Integration: BookingPage Component
 * Collects complete Patient details, fetches doctors from MongoDB,
 * dynamically handles time slot availability & conflict prevention,
 * and persists the appointment into MongoDB.
 */
function BookingPage() {
  // Predefined appointment time slots
  const PREDEFINED_SLOTS = [
    '09:00 AM - 09:30 AM',
    '09:30 AM - 10:00 AM',
    '10:00 AM - 10:30 AM',
    '10:30 AM - 11:00 AM',
    '11:00 AM - 11:30 AM',
    '11:30 AM - 12:00 PM',
    '02:00 PM - 02:30 PM',
    '02:30 PM - 03:00 PM',
    '03:00 PM - 03:30 PM',
    '03:30 PM - 04:00 PM',
    '04:00 PM - 04:30 PM',
    '04:30 PM - 05:00 PM'
  ];

  // Blood group enum options
  const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    bloodGroup: '',
    age: '',
    doctorId: '',
    date: '',
    timeSlot: '',
    reason: ''
  });

  // State for fetched doctors and selected doctor object
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);

  // Status and feedback states
  const [loading, setLoading] = useState(false);
  const [fetchingDoctors, setFetchingDoctors] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submittedAppointment, setSubmittedAppointment] = useState(null);

  // Function to fetch doctors from MongoDB
  const fetchDoctorsFromDB = async () => {
    try {
      setFetchingDoctors(true);
      const response = await fetch('http://localhost:5000/api/v1/db/doctors');
      if (!response.ok) {
        throw new Error('Failed to fetch doctors from database');
      }
      const result = await response.json();
      if (result.success && Array.isArray(result.data)) {
        setDoctors(result.data);
      }
    } catch (err) {
      setError(err.message || 'Unable to connect to backend server');
    } finally {
      setFetchingDoctors(false);
    }
  };

  // Fetch doctors on component mount
  useEffect(() => {
    fetchDoctorsFromDB();
  }, []);

  // Update selected doctor object when doctorId changes
  useEffect(() => {
    if (formData.doctorId && doctors.length > 0) {
      const doc = doctors.find((d) => d._id === formData.doctorId);
      setSelectedDoctor(doc || null);
    } else {
      setSelectedDoctor(null);
    }
  }, [formData.doctorId, doctors]);

  // Handle generic form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
    // Clear slot selection if doctor or date changes
    if (name === 'doctorId' || name === 'date') {
      setFormData((prev) => ({ ...prev, [name]: value, timeSlot: '' }));
    }
  };

  // Check if a time slot is already booked for selected doctor and date
  const isSlotBooked = (slot) => {
    if (!selectedDoctor || !formData.date || !selectedDoctor.bookedSlots) {
      return false;
    }
    return selectedDoctor.bookedSlots.some(
      (booked) => booked.date === formData.date && booked.timeSlot === slot
    );
  };

  // Handle Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmittedAppointment(null);

    // Basic frontend validations
    if (!formData.name.trim()) return setError('Patient name is required');
    if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) return setError('Valid email is required');
    if (!formData.phone.trim()) return setError('Phone number is required');
    if (!formData.bloodGroup) return setError('Please select a blood group');
    if (!formData.age || isNaN(formData.age) || Number(formData.age) <= 0) return setError('Valid age is required');
    if (!formData.doctorId) return setError('Please select a doctor');
    if (!formData.date) return setError('Please select an appointment date');
    if (!formData.timeSlot) return setError('Please select an available time slot');
    if (formData.reason && formData.reason.length > 300) return setError('Reason cannot exceed 300 characters');

    setLoading(true);

    const payload = {
      patient: {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        bloodGroup: formData.bloodGroup,
        age: Number(formData.age)
      },
      doctorId: formData.doctorId,
      date: formData.date,
      timeSlot: formData.timeSlot,
      reason: formData.reason.trim()
    };

    try {
      const response = await fetch('http://localhost:5000/api/v1/db/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || result.error || 'Failed to book appointment');
      }

      setSuccess('Appointment Booked Successfully in MongoDB!');
      setSubmittedAppointment(result.appointment);

      // Refresh doctor list to ensure newly booked slot is marked unavailable
      await fetchDoctorsFromDB();

      // Reset appointment-specific fields
      setFormData((prev) => ({
        ...prev,
        timeSlot: '',
        reason: ''
      }));
    } catch (err) {
      setError(err.message || 'Error communicating with backend database');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <h2>Hospital Appointment Booking</h2>
      <p className="page-description">
        Fill in the complete patient and consultation details to schedule an appointment persisted in MongoDB.
      </p>

      {/* Messages */}
      {error && (
        <div className="message-box error-box">
          <p><strong>Error:</strong> {error}</p>
        </div>
      )}

      {success && (
        <div className="message-box success-msg">
          <p><strong>Success:</strong> {success}</p>
        </div>
      )}

      <div className="booking-layout">
        {/* Form Container */}
        <form onSubmit={handleSubmit} className="booking-form">
          <h3 className="form-section-title">1. Patient Information</h3>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="name">Patient Name *</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="e.g. Dhruv Sheth"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="email">Email Address *</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="e.g. dhruv@example.com"
                required
              />
            </div>
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label htmlFor="phone">Phone Number *</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="e.g. 9876543210"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="bloodGroup">Blood Group *</label>
              <select
                id="bloodGroup"
                name="bloodGroup"
                value={formData.bloodGroup}
                onChange={handleInputChange}
                required
              >
                <option value="">-- Select --</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="age">Age *</label>
              <input
                type="number"
                id="age"
                name="age"
                min="1"
                max="120"
                value={formData.age}
                onChange={handleInputChange}
                placeholder="e.g. 21"
                required
              />
            </div>
          </div>

          <h3 className="form-section-title" style={{ marginTop: '1.5rem' }}>
            2. Appointment Information
          </h3>

          <div className="form-group">
            <label htmlFor="doctorId">Select Doctor *</label>
            <select
              id="doctorId"
              name="doctorId"
              value={formData.doctorId}
              onChange={handleInputChange}
              required
            >
              <option value="">
                {fetchingDoctors ? '-- Loading Doctors from Database... --' : '-- Select a Doctor --'}
              </option>
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  {doc.name} — {doc.specialisation}
                </option>
              ))}
            </select>
          </div>

          {/* Selected Doctor Info Card */}
          {selectedDoctor && (
            <div className="doctor-info-preview">
              <p>
                <strong>Specialisation:</strong> {selectedDoctor.specialisation} |{' '}
                <strong>Status:</strong>{' '}
                <span className={selectedDoctor.available ? 'badge-available' : 'badge-unavailable'}>
                  {selectedDoctor.available ? 'Available' : 'Unavailable'}
                </span>
              </p>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="date">Appointment Date *</label>
            <input
              type="date"
              id="date"
              name="date"
              value={formData.date}
              onChange={handleInputChange}
              required
            />
          </div>

          {/* Dynamic Available Time Slots */}
          <div className="form-group">
            <label>Available Time Slots *</label>
            {!formData.doctorId || !formData.date ? (
              <p className="hint-text">Please select a doctor and date to view slot availability.</p>
            ) : (
              <div className="slot-grid">
                {PREDEFINED_SLOTS.map((slot) => {
                  const booked = isSlotBooked(slot);
                  const isSelected = formData.timeSlot === slot;
                  return (
                    <button
                      type="button"
                      key={slot}
                      disabled={booked}
                      className={`slot-chip ${isSelected ? 'selected' : ''} ${booked ? 'booked' : 'available'}`}
                      onClick={() => !booked && setFormData((prev) => ({ ...prev, timeSlot: slot }))}
                    >
                      <span>{slot}</span>
                      <small>{booked ? '(Booked)' : '(Available)'}</small>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="reason">Consultation Reason (Max 300 chars)</label>
            <textarea
              id="reason"
              name="reason"
              rows="3"
              maxLength="300"
              value={formData.reason}
              onChange={handleInputChange}
              placeholder="e.g. Regular annual checkup, chest discomfort..."
            ></textarea>
            <small className="char-count">{formData.reason.length}/300 characters</small>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Booking Appointment in MongoDB...' : 'Book Appointment'}
          </button>
        </form>

        {/* Live State & Real-Time Preview Box */}
        <div className="state-preview-box">
          <h3>Live Booking Summary</h3>
          <p className="state-subtitle">Real-time state verification:</p>
          <div className="preview-details">
            <p>
              <strong>Patient Name:</strong>{' '}
              <span className="highlight-text">{formData.name || '(Not entered)'}</span>
            </p>
            <p>
              <strong>Email:</strong>{' '}
              <span className="highlight-text">{formData.email || '(Not entered)'}</span>
            </p>
            <p>
              <strong>Phone:</strong>{' '}
              <span className="highlight-text">{formData.phone || '(Not entered)'}</span>
            </p>
            <p>
              <strong>Blood Group:</strong>{' '}
              <span className="highlight-text">{formData.bloodGroup || '(Not selected)'}</span>
            </p>
            <p>
              <strong>Age:</strong>{' '}
              <span className="highlight-text">{formData.age ? `${formData.age} yrs` : '(Not entered)'}</span>
            </p>
            <hr style={{ margin: '0.8rem 0', borderColor: '#cbd5e0' }} />
            <p>
              <strong>Doctor :</strong>{' '}
              <span className="highlight-text">
                {selectedDoctor ? `${selectedDoctor.name} (${selectedDoctor.specialisation})` : '(No doctor selected)'}
              </span>
            </p>
            <p>
              <strong>Date:</strong>{' '}
              <span className="highlight-text">{formData.date || '(No date selected)'}</span>
            </p>
            <p>
              <strong>Time Slot:</strong>{' '}
              <span className="highlight-text">{formData.timeSlot || '(No slot chosen)'}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Confirmation & Rendered AppointmentCard */}
      {submittedAppointment && (
        <section className="section-block submitted-section">
          <h3>Appointment Confirmation (Stored in MongoDB)</h3>
          <p>The appointment was saved to MongoDB and rendered via reusable <code>AppointmentCard</code>:</p>
          <div className="card-single-container">
            <AppointmentCard
              patientName={submittedAppointment.patientName || formData.name}
              doctorName={submittedAppointment.doctorName || (selectedDoctor ? selectedDoctor.name : '')}
              date={submittedAppointment.date}
              timeSlot={submittedAppointment.timeSlot}
              status={submittedAppointment.status || 'pending'}
            />
          </div>
        </section>
      )}
    </div>
  );
}

export default BookingPage;
