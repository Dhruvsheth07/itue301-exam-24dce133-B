import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard.jsx';
import Loading from '../components/Loading.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { appointmentAPI } from '../services/api.js';

function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [visitTypeFilter, setVisitTypeFilter] = useState('all');

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await appointmentAPI.getMyAppointments(token);
      const payload = response.data;
      const list = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.appointments)
          ? payload.appointments
          : Array.isArray(payload?.data)
            ? payload.data
            : [];
      setAppointments(list);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError('Unable to load your appointments. Please try again.');
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const handleCancel = async (appointmentNo) => {
    setActionError('');
    const target = appointments.find((item) => item.appointmentNo === appointmentNo);
    const appointmentId = target?._id || target?.id || appointmentNo;

    try {
      const response = await appointmentAPI.cancelAppointment(appointmentId, token);
      const updated = response.data?.appointment || response.data?.data || response.data;

      // Update only the matching appointment in local state using the server response
      setAppointments((prev) =>
        prev.map((item) => {
          const matchesById =
            item._id && updated?._id && String(item._id) === String(updated._id);
          const matchesByNo = item.appointmentNo === appointmentNo;
          if (!matchesById && !matchesByNo) return item;
          return {
            ...item,
            ...(updated && typeof updated === 'object' ? updated : {}),
            status: updated?.status || 'cancelled',
          };
        })
      );
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionError(
        err.response?.data?.message || 'Unable to cancel appointment. Please try again.'
      );
    }
  };

  // Both filters operate locally on the already-fetched appointments array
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
            Status
          </label>
          <select
            id="filter-status"
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All</option>
            <option value="booked">booked</option>
            <option value="checked-in">checked-in</option>
            <option value="in-consultation">in-consultation</option>
            <option value="completed">completed</option>
            <option value="cancelled">cancelled</option>
          </select>
        </div>

        <div className="form-group filter-field">
          <label htmlFor="filter-visit-type" className="form-label">
            Visit Type
          </label>
          <select
            id="filter-visit-type"
            className="form-control"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            <option value="all">All</option>
            <option value="in-person">in-person</option>
            <option value="video">video</option>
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
          <button type="button" className="btn btn-outline btn-sm" onClick={fetchAppointments}>
            Retry
          </button>
        </div>
      )}

      {actionError && (
        <div className="alert alert-error" role="alert">
          <span>{actionError}</span>
        </div>
      )}

      {loading ? (
        <Loading message="Loading your appointments..." />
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
              doctorName={
                appointment.doctorName || appointment.doctorId?.name || appointment.doctor?.name
              }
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
