import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Loading from '../components/Loading.jsx';
import { formatAppointmentDate } from '../components/AppointmentCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { appointmentAPI, doctorAPI } from '../services/api.js';

const ALLOWED_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function getTodayISODate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  // Controlled booking form state
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [bookedAppointmentNo, setBookedAppointmentNo] = useState('');

  const fetchDoctors = useCallback(async () => {
    setLoadingDoctors(true);
    setDoctorsError('');

    try {
      const response = await doctorAPI.getDoctors();
      const payload = response.data;
      const list = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.doctors)
          ? payload.doctors
          : Array.isArray(payload?.data)
            ? payload.data
            : [];
      setDoctors(list);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      const message =
        err.response?.data?.message ||
        'Unable to load doctors from the server. Please verify the backend API is running.';
      setDoctorsError(message);
      setDoctors([]);
    } finally {
      setLoadingDoctors(false);
    }
  }, [logout, navigate]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  // Derive selected doctor, availability, and payable fee directly during render
  const selectedDoctor =
    doctors.find((doc) => String(doc._id || doc.id) === String(doctorId)) || null;
  const baseConsultationFee = Number(selectedDoctor?.consultationFee ?? 0);
  const payableFee = selectedDoctor
    ? Math.round(visitType === 'video' ? baseConsultationFee * 0.8 : baseConsultationFee)
    : 0;

  const unavailableDateKeys = Array.isArray(selectedDoctor?.unavailableDates)
    ? selectedDoctor.unavailableDates.map((d) => new Date(d).toISOString().slice(0, 10))
    : [];

  const isSelectedDoctorUnavailable = Boolean(
    selectedDoctor && (selectedDoctor.isAvailable === false || selectedDoctor.isActive === false)
  );
  const isSelectedDateUnavailable = Boolean(date && unavailableDateKeys.includes(date));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setBookedAppointmentNo('');

    if (!doctorId) {
      setFormError('Please select a doctor.');
      return;
    }

    if (isSelectedDoctorUnavailable) {
      setFormError('Selected doctor is currently unavailable.');
      return;
    }

    if (!date) {
      setFormError('Please choose an appointment date.');
      return;
    }

    if (isSelectedDateUnavailable) {
      setFormError('This doctor is unavailable on the selected date.');
      return;
    }

    if (!ALLOWED_SLOTS.includes(timeSlot)) {
      setFormError('Please select one of the available morning time slots.');
      return;
    }

    if (visitType !== 'in-person' && visitType !== 'video') {
      setFormError('Please select a valid visit type.');
      return;
    }

    setSubmitting(true);

    try {
      const response = await appointmentAPI.bookAppointment(
        {
          doctorId,
          date,
          timeSlot,
          visitType,
        },
        token
      );

      const payload = response.data || {};
      const created = payload.appointment || payload.data || payload;
      const appointmentNo = payload.appointmentNo || created?.appointmentNo;

      setBookedAppointmentNo(appointmentNo || 'Confirmed');
      setTimeSlot('');
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      const serverMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Unable to book appointment. Please try again.';
      setFormError(serverMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Book an Appointment</h1>
          <p className="page-subtitle">
            Choose a specialist, preferred clinic date, 30-minute slot, and visit mode.
          </p>
        </div>
      </div>

      {doctorsError && (
        <div className="alert alert-error" role="alert">
          <span>{doctorsError}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={fetchDoctors}>
            Retry
          </button>
        </div>
      )}

      {formError && (
        <div className="alert alert-error" role="alert">
          <span>{formError}</span>
        </div>
      )}

      {bookedAppointmentNo && (
        <div className="alert alert-success" role="status">
          <span>
            Appointment booked successfully! Your appointment number is{' '}
            <strong>{bookedAppointmentNo}</strong>.
          </span>
          <Link to="/my-appointments" className="btn btn-outline btn-sm">
            View My Appointments
          </Link>
        </div>
      )}

      <div className="booking-grid">
        <div className="card">
          {loadingDoctors && <Loading message="Loading available doctors..." />}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="booking-doctor" className="form-label">
                Select Doctor
              </label>
              <select
                id="booking-doctor"
                className="form-control"
                value={doctorId}
                onChange={(e) => {
                  setDoctorId(e.target.value);
                  setFormError('');
                }}
                disabled={loadingDoctors || doctors.length === 0}
              >
                <option value="">
                  {loadingDoctors
                    ? 'Loading doctors...'
                    : doctors.length === 0
                      ? 'No doctors loaded from API'
                      : '-- Choose a specialist --'}
                </option>
                {doctors.map((doc) => {
                  const id = doc._id || doc.id;
                  const specialization = doc.specialization ? ` (${doc.specialization})` : '';
                  const feeLabel =
                    doc.consultationFee !== undefined ? ` — ₹${doc.consultationFee}` : '';
                  const isDisabled = doc.isAvailable === false || doc.isActive === false;
                  const availabilityLabel = isDisabled ? ' [Unavailable]' : '';
                  return (
                    <option key={id} value={id} disabled={isDisabled}>
                      {doc.name}
                      {specialization}
                      {feeLabel}
                      {availabilityLabel}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="booking-date" className="form-label">
                Appointment Date
              </label>
              <input
                id="booking-date"
                type="date"
                className="form-control"
                min={getTodayISODate()}
                value={date}
                disabled={isSelectedDoctorUnavailable}
                onChange={(e) => {
                  setDate(e.target.value);
                  setFormError('');
                }}
              />

              {selectedDoctor && unavailableDateKeys.length > 0 && (
                <div style={{ marginTop: '0.35rem' }}>
                  <span className="field-hint">Doctor Unavailable Dates:</span>
                  <div className="unavailable-dates-list">
                    {unavailableDateKeys.map((dateKey) => (
                      <span key={dateKey} className="unavailable-date-badge">
                        {formatAppointmentDate(dateKey)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {isSelectedDateUnavailable && (
                <div className="alert alert-warning" role="alert" style={{ marginTop: '0.6rem', marginBottom: 0 }}>
                  <span>This doctor is unavailable on the selected date. Please pick another date.</span>
                </div>
              )}
            </div>

            <div className="form-group">
              <span className="form-label">Select Time Slot</span>
              <div className="slot-grid" role="radiogroup" aria-label="Available time slots">
                {ALLOWED_SLOTS.map((slot) => {
                  const selected = timeSlot === slot;
                  return (
                    <label
                      key={slot}
                      className={`slot-option ${selected ? 'slot-option-selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="timeSlot"
                        value={slot}
                        checked={selected}
                        onChange={(e) => setTimeSlot(e.target.value)}
                      />
                      <span>{slot}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="form-group">
              <span className="form-label">Visit Type</span>
              <div className="visit-type-grid" role="radiogroup" aria-label="Visit type">
                <label
                  className={`visit-card ${visitType === 'in-person' ? 'visit-card-selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="visitType"
                    value="in-person"
                    checked={visitType === 'in-person'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <span className="visit-card-title">In-Person Visit</span>
                  <span className="visit-card-note">Standard clinic consultation fee</span>
                </label>

                <label
                  className={`visit-card ${visitType === 'video' ? 'visit-card-selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="visitType"
                    value="video"
                    checked={visitType === 'video'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <span className="visit-card-title">Video Consultation</span>
                  <span className="visit-card-note">20% discount applied automatically</span>
                </label>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={
                loadingDoctors ||
                doctors.length === 0 ||
                submitting ||
                isSelectedDoctorUnavailable ||
                isSelectedDateUnavailable
              }
            >
              {submitting ? 'Booking Appointment...' : 'Confirm Appointment'}
            </button>
          </form>
        </div>

        <aside className="summary-card" aria-label="Consultation summary">
          <h2 className="summary-title">Consultation Summary</h2>

          <div className="summary-rows">
            <div className="summary-row">
              <span>Doctor</span>
              <strong>{selectedDoctor ? selectedDoctor.name : 'Not selected'}</strong>
            </div>
            <div className="summary-row">
              <span>Speciality</span>
              <strong>{selectedDoctor?.specialization || '—'}</strong>
            </div>
            <div className="summary-row">
              <span>Date</span>
              <strong>{date ? formatAppointmentDate(date) : '—'}</strong>
            </div>
            <div className="summary-row">
              <span>Time Slot</span>
              <strong>{timeSlot || '—'}</strong>
            </div>
            <div className="summary-row">
              <span>Visit Type</span>
              <strong>{visitType === 'video' ? 'Video Consultation' : 'In-Person'}</strong>
            </div>
            <div className="summary-row">
              <span>Base Consultation Fee</span>
              <strong>{selectedDoctor ? `₹${baseConsultationFee}` : '—'}</strong>
            </div>
          </div>

          <div className="summary-total">
            <span className="summary-total-label">Payable Fee</span>
            <span className="summary-total-value">
              {selectedDoctor ? `₹${payableFee}` : '₹0'}
            </span>
          </div>

          {selectedDoctor && visitType === 'video' && (
            <span className="discount-pill">
              20% Video Consultation discount applied (Saved ₹
              {Math.round(baseConsultationFee - payableFee)})
            </span>
          )}
        </aside>
      </div>
    </section>
  );
}

export default BookAppointmentPage;
