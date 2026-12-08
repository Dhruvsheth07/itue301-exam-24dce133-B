import { useState } from 'react';
import { Link } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard.jsx';
import Loading from '../components/Loading.jsx';

function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading] = useState(false);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [visitTypeFilter, setVisitTypeFilter] = useState('all');

  const handleCancel = (appointmentNo) => {
    setError('');
    setAppointments((prev) =>
      prev.map((item) =>
        item.appointmentNo === appointmentNo ? { ...item, status: 'cancelled' } : item
      )
    );
  };

  const filteredAppointments = appointments.filter((item) => {
    const matchesStatus =
      statusFilter === 'all' || String(item.status).toLowerCase() === statusFilter;
    const matchesVisitType =
      visitTypeFilter === 'all' || String(item.visitType).toLowerCase() === visitTypeFilter;
    return matchesStatus && matchesVisitType;
  });

  const bookedCount = appointments.filter(
    (item) => String(item.status).toLowerCase() === 'booked'
  ).length;
  const completedCount = appointments.filter(
    (item) => String(item.status).toLowerCase() === 'completed'
  ).length;

  return (
    <section className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Appointments</h1>
          <p className="page-subtitle">
            Track upcoming visits, check consultation status, and manage cancellations.
          </p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + Book New Appointment
        </Link>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Appointments</div>
          <div className="stat-value">{appointments.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Upcoming Booked</div>
          <div className="stat-value">{bookedCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Visits</div>
          <div className="stat-value">{completedCount}</div>
        </div>
      </div>

      <div className="filters-bar">
        <div className="form-group filter-field">
          <label htmlFor="filter-status" className="form-label">
            Filter by Status
          </label>
          <select
            id="filter-status"
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="booked">Booked</option>
            <option value="checked-in">Checked-In</option>
            <option value="in-consultation">In Consultation</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="form-group filter-field">
          <label htmlFor="filter-visit-type" className="form-label">
            Filter by Visit Type
          </label>
          <select
            id="filter-visit-type"
            className="form-control"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            <option value="all">All Visit Types</option>
            <option value="in-person">In-Person</option>
            <option value="video">Video</option>
          </select>
        </div>

        {(statusFilter !== 'all' || visitTypeFilter !== 'all') && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              setStatusFilter('all');
              setVisitTypeFilter('all');
            }}
          >
            Clear Filters
          </button>
        )}
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <Loading message="Fetching your appointments..." />
      ) : filteredAppointments.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            +
          </div>
          <h2 className="empty-title">No appointments found</h2>
          <p className="empty-description">
            {appointments.length === 0
              ? 'You have not booked any appointments yet. Schedule your first clinic or video visit.'
              : 'No appointments match your active status or visit type filters.'}
          </p>
          <Link to="/book" className="btn btn-primary">
            Book an Appointment
          </Link>
        </div>
      ) : (
        <div className="appointments-grid">
          {filteredAppointments.map((appointment) => (
            <AppointmentCard
              key={appointment._id || appointment.appointmentNo}
              appointmentNo={appointment.appointmentNo}
              doctorName={appointment.doctorName || appointment.doctor?.name}
              date={appointment.date}
              timeSlot={appointment.timeSlot}
              visitType={appointment.visitType}
              status={appointment.status}
              fee={appointment.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default MyAppointmentsPage;
