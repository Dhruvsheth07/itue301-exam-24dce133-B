import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { formatAppointmentDate } from '../components/AppointmentCard.jsx';
import Loading from '../components/Loading.jsx';

const NEXT_STATUS_MAP = {
  booked: { next: 'checked-in', label: 'Check In Patient' },
  'checked-in': { next: 'in-consultation', label: 'Start Consultation' },
  'in-consultation': { next: 'completed', label: 'Mark Completed' },
};

function DoctorPanel() {
  const { user } = useAuth();
  const [isAvailable, setIsAvailable] = useState(true);
  const [appointments, setAppointments] = useState([]);
  const [loading] = useState(false);

  const handleToggleAvailability = () => {
    setIsAvailable((prev) => !prev);
  };

  const handleAdvanceStatus = (appointmentNo) => {
    setAppointments((prev) =>
      prev.map((item) => {
        if (item.appointmentNo !== appointmentNo) return item;
        const transition = NEXT_STATUS_MAP[item.status];
        return transition ? { ...item, status: transition.next } : item;
      })
    );
  };

  const bookedCount = appointments.filter((a) => a.status === 'booked').length;
  const checkedInCount = appointments.filter((a) => a.status === 'checked-in').length;
  const inConsultationCount = appointments.filter(
    (a) => a.status === 'in-consultation'
  ).length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;

  return (
    <section className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Doctor Consultation Panel</h1>
          <p className="page-subtitle">
            Manage availability and progress patient appointments sequentially.
          </p>
        </div>
      </div>

      <div className="availability-card">
        <div>
          <strong style={{ display: 'block', fontSize: '1rem' }}>
            {user?.name || 'Doctor'} — Clinic Availability
          </strong>
          <span className="field-hint">
            Toggle availability to accept or pause new patient bookings.
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span
            className={`availability-pill ${isAvailable ? 'availability-on' : 'availability-off'}`}
          >
            {isAvailable ? 'Available for Bookings' : 'Currently Unavailable'}
          </span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={handleToggleAvailability}
          >
            {isAvailable ? 'Mark Unavailable' : 'Mark Available'}
          </button>
        </div>
      </div>

      <div className="stats-grid stats-grid-4">
        <div className="stat-card">
          <div className="stat-label">Booked</div>
          <div className="stat-value">{bookedCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Checked-In</div>
          <div className="stat-value">{checkedInCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">In Consultation</div>
          <div className="stat-value">{inConsultationCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value">{completedCount}</div>
        </div>
      </div>

      {loading ? (
        <Loading message="Loading doctor appointment queue..." />
      ) : appointments.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            Rx
          </div>
          <h2 className="empty-title">No patient appointments in queue</h2>
          <p className="empty-description">
            Assigned patient bookings will appear here for sequential check-in, consultation,
            and completion updates.
          </p>
        </div>
      ) : (
        <div className="queue-list">
          {appointments.map((appointment) => {
            const nextAction = NEXT_STATUS_MAP[appointment.status];
            return (
              <div key={appointment._id || appointment.appointmentNo} className="queue-item">
                <div className="queue-meta">
                  <div className="queue-top">
                    <span className="appointment-no">{appointment.appointmentNo}</span>
                    <span className="queue-patient">
                      {appointment.patientName || appointment.patient?.name || 'Patient'}
                    </span>
                    {String(appointment.visitType).toLowerCase() === 'video' && (
                      <span className="visit-tag visit-tag-video">VIDEO</span>
                    )}
                    <span className={`status-badge status-${appointment.status}`}>
                      {appointment.status}
                    </span>
                  </div>
                  <div className="queue-sub">
                    {formatAppointmentDate(appointment.date)} at {appointment.timeSlot} &middot;
                    Fee: ₹{Math.round(Number(appointment.fee) || 0)}
                  </div>
                </div>

                {nextAction && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleAdvanceStatus(appointment.appointmentNo)}
                  >
                    {nextAction.label}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default DoctorPanel;
