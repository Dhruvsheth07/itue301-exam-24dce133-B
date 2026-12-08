import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Loading from '../components/Loading.jsx';
import { formatAppointmentDate } from '../components/AppointmentCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { appointmentAPI, doctorAPI } from '../services/api.js';

const NEXT_STATUS_MAP = {
  booked: { next: 'checked-in', label: 'Check In Patient' },
  'checked-in': { next: 'in-consultation', label: 'Start Consultation' },
  'in-consultation': { next: 'completed', label: 'Mark Completed' },
};

function getTodayISODate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function DoctorPanel() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [summary, setSummary] = useState({
    totalAppointments: 0,
    todayAppointments: 0,
    upcomingAppointments: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Availability management states
  const [togglingGlobal, setTogglingGlobal] = useState(false);
  const [leaveDate, setLeaveDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [savingLeave, setSavingLeave] = useState(false);
  const [leaveWarning, setLeaveWarning] = useState(null);
  const [busyAppointmentId, setBusyAppointmentId] = useState('');

  const handleAuthRedirect = useCallback(
    (err) => {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return true;
      }
      return false;
    },
    [logout, navigate]
  );

  const loadDoctorDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [profileRes, apptsRes] = await Promise.all([
        doctorAPI.getMyProfile(token),
        doctorAPI.getMyAppointments(token),
      ]);

      const profileDoc = profileRes.data?.doctor || apptsRes.data?.doctor || null;
      setDoctor(profileDoc);
      setAppointments(
        Array.isArray(apptsRes.data?.appointments) ? apptsRes.data.appointments : []
      );
      if (apptsRes.data?.summary) {
        setSummary(apptsRes.data.summary);
      }
    } catch (err) {
      if (handleAuthRedirect(err)) return;
      setError(
        err.response?.data?.message || 'Unable to load your doctor dashboard. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [token, handleAuthRedirect]);

  useEffect(() => {
    loadDoctorDashboard();
  }, [loadDoctorDashboard]);

  const handleToggleGlobalAvailability = async () => {
    if (!doctor) return;
    setTogglingGlobal(true);
    setError('');
    setFeedback('');

    try {
      const res = await doctorAPI.updateMyAvailability(!doctor.isAvailable, token);
      if (res.data?.doctor) {
        setDoctor((prev) => ({ ...prev, ...res.data.doctor }));
      } else {
        setDoctor((prev) => ({ ...prev, isAvailable: !prev.isAvailable }));
      }
      setFeedback(
        `Global availability set to ${!doctor.isAvailable ? 'Available' : 'Unavailable'}.`
      );
    } catch (err) {
      if (handleAuthRedirect(err)) return;
      setError(err.response?.data?.message || 'Unable to update global availability.');
    } finally {
      setTogglingGlobal(false);
    }
  };

  const handleAdvanceStatus = async (appointment) => {
    const transition = NEXT_STATUS_MAP[appointment.status];
    if (!transition) return;

    setBusyAppointmentId(appointment._id);
    setError('');
    setFeedback('');

    try {
      const res = await appointmentAPI.updateStatus(appointment._id, transition.next, token);
      const updated = res.data?.appointment;
      if (updated) {
        setAppointments((prev) =>
          prev.map((item) => (item._id === updated._id ? updated : item))
        );
        setFeedback(`Appointment ${updated.appointmentNo} updated to '${updated.status}'.`);
      }
    } catch (err) {
      if (handleAuthRedirect(err)) return;
      setError(err.response?.data?.message || 'Unable to update appointment status.');
    } finally {
      setBusyAppointmentId('');
    }
  };

  const submitUnavailableDate = async (confirm = false) => {
    setError('');
    setFeedback('');

    if (!leaveDate) {
      setError('Please select a date to mark as unavailable.');
      return;
    }

    setSavingLeave(true);

    try {
      const res = await doctorAPI.addUnavailableDate(
        {
          date: leaveDate,
          reason: leaveReason.trim() || 'Personal Leave',
          confirm,
        },
        token
      );

      setDoctor((prev) => ({
        ...prev,
        unavailableDates: res.data?.unavailableDates || prev.unavailableDates,
        unavailableLeaveNotes: res.data?.unavailableLeaveNotes || prev.unavailableLeaveNotes,
      }));
      setLeaveWarning(null);
      setLeaveDate('');
      setLeaveReason('');
      setFeedback(
        res.data?.existingAppointmentsWarning ||
          `Date marked unavailable (${formatAppointmentDate(leaveDate)}).`
      );
    } catch (err) {
      if (handleAuthRedirect(err)) return;

      if (err.response?.status === 409 && err.response?.data?.requiresConfirmation) {
        setLeaveWarning({
          date: leaveDate,
          reason: leaveReason.trim() || 'Personal Leave',
          message: err.response.data.message,
          count: err.response.data.existingAppointmentsCount,
        });
      } else {
        setError(err.response?.data?.message || 'Unable to mark selected date as unavailable.');
      }
    } finally {
      setSavingLeave(false);
    }
  };

  const handleMarkDateUnavailable = (event) => {
    event.preventDefault();
    submitUnavailableDate(false);
  };

  const handleRemoveUnavailableDate = async (dateIso) => {
    const dateKey = new Date(dateIso).toISOString().slice(0, 10);
    setSavingLeave(true);
    setError('');
    setFeedback('');

    try {
      const res = await doctorAPI.removeUnavailableDate(dateKey, token);
      setDoctor((prev) => ({
        ...prev,
        unavailableDates: res.data?.unavailableDates || [],
        unavailableLeaveNotes: res.data?.unavailableLeaveNotes || [],
      }));
      setFeedback(`Availability restored for ${formatAppointmentDate(dateKey)}.`);
    } catch (err) {
      if (handleAuthRedirect(err)) return;
      setError(err.response?.data?.message || 'Unable to restore availability for that date.');
    } finally {
      setSavingLeave(false);
    }
  };

  if (loading) {
    return (
      <section className="container">
        <Loading fullPage message="Loading doctor dashboard..." />
      </section>
    );
  }

  const leaveNotesByDate = new Map(
    (doctor?.unavailableLeaveNotes || []).map((note) => [
      new Date(note.date).toISOString().slice(0, 10),
      note.reason,
    ])
  );

  const unavailableDates = Array.isArray(doctor?.unavailableDates) ? doctor.unavailableDates : [];

  return (
    <section className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Doctor Consultation Panel</h1>
          <p className="page-subtitle">
            {doctor
              ? `${doctor.name} · ${doctor.specialization} · Fee: ₹${doctor.consultationFee}`
              : `${user?.name || 'Doctor'} — Clinic Workspace`}
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={loadDoctorDashboard}>
            Refresh
          </button>
        </div>
      )}

      {feedback && (
        <div className="alert alert-success" role="status">
          <span>{feedback}</span>
        </div>
      )}

      {/* Dashboard Overview */}
      {doctor && (
        <>
          <div className="availability-card">
            <div>
              <strong style={{ display: 'block', fontSize: '1rem' }}>
                {doctor.name} — {doctor.specialization} (₹{doctor.consultationFee})
              </strong>
              <span className="field-hint">
                Global clinic availability controls whether patients can book new slots.
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span
                className={`availability-pill ${
                  doctor.isAvailable ? 'availability-on' : 'availability-off'
                }`}
              >
                {doctor.isAvailable ? 'Available' : 'Unavailable'}
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={togglingGlobal}
                onClick={handleToggleGlobalAvailability}
              >
                {togglingGlobal
                  ? 'Updating...'
                  : doctor.isAvailable
                    ? 'Set Unavailable'
                    : 'Set Available'}
              </button>
            </div>
          </div>

          <div className="stats-grid stats-grid-4">
            <div className="stat-card">
              <div className="stat-label">Total Appointments</div>
              <div className="stat-value">{summary.totalAppointments}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Today&apos;s Appointments</div>
              <div className="stat-value">{summary.todayAppointments}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Upcoming Appointments</div>
              <div className="stat-value">{summary.upcomingAppointments}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Marked Leave Dates</div>
              <div className="stat-value">{unavailableDates.length}</div>
            </div>
          </div>
        </>
      )}

      {/* Manage Availability Section */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="section-header" style={{ marginBottom: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.15rem' }}>Manage Availability &amp; Leave Dates</h2>
            <p className="field-hint">
              Mark specific dates as unavailable without affecting other open calendar dates.
            </p>
          </div>
        </div>

        {leaveWarning && (
          <div className="alert alert-warning" role="alert">
            <div>
              <strong>Existing Appointments Warning:</strong> {leaveWarning.message}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setLeaveWarning(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={savingLeave}
                onClick={() => submitUnavailableDate(true)}
              >
                Confirm &amp; Mark Unavailable
              </button>
            </div>
          </div>
        )}

        <div className="leave-grid">
          <form className="form-stack" onSubmit={handleMarkDateUnavailable} noValidate>
            <div className="form-group">
              <label htmlFor="leave-date" className="form-label">
                Select Unavailable Date
              </label>
              <input
                id="leave-date"
                type="date"
                className="form-control"
                min={getTodayISODate()}
                value={leaveDate}
                onChange={(e) => {
                  setLeaveDate(e.target.value);
                  setLeaveWarning(null);
                }}
              />
            </div>

            <div className="form-group">
              <label htmlFor="leave-reason" className="form-label">
                Leave Reason (Optional)
              </label>
              <input
                id="leave-reason"
                type="text"
                className="form-control"
                placeholder="e.g. Personal Leave, Medical Conference"
                value={leaveReason}
                onChange={(e) => setLeaveReason(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={savingLeave || !doctor}>
              {savingLeave ? 'Saving...' : 'Mark as Unavailable'}
            </button>
          </form>

          <div>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.35rem' }}>
              Unavailable Dates ({unavailableDates.length})
            </h3>
            <p className="field-hint">
              Patients cannot book consultations on the dates listed below.
            </p>

            {unavailableDates.length === 0 ? (
              <div className="empty-state" style={{ marginTop: '0.75rem', padding: '1.5rem' }}>
                <p className="empty-description" style={{ marginBottom: 0 }}>
                  No leave dates marked. All upcoming dates follow your global availability.
                </p>
              </div>
            ) : (
              <div className="leave-chips">
                {unavailableDates.map((d) => {
                  const dateKey = new Date(d).toISOString().slice(0, 10);
                  const reasonText = leaveNotesByDate.get(dateKey) || 'Unavailable';
                  return (
                    <div key={dateKey} className="leave-chip">
                      <div>
                        <strong>{formatAppointmentDate(dateKey)}</strong>
                        <div className="field-hint">{reasonText}</div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        disabled={savingLeave}
                        onClick={() => handleRemoveUnavailableDate(d)}
                      >
                        Restore Date
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Doctor's My Appointments Section */}
      <div className="card">
        <div className="section-header" style={{ marginBottom: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.15rem' }}>My Appointments</h2>
            <p className="field-hint">
              Update assigned appointments sequentially: booked → checked-in → in-consultation →
              completed.
            </p>
          </div>
        </div>

        {appointments.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon" aria-hidden="true">
              Rx
            </div>
            <h3 className="empty-title">No patient appointments in queue</h3>
            <p className="empty-description">
              Assigned patient bookings will appear here for sequential check-in, consultation, and
              completion updates.
            </p>
          </div>
        ) : (
          <div className="queue-list">
            {appointments.map((appointment) => {
              const nextAction = NEXT_STATUS_MAP[appointment.status];
              const isBusy = String(busyAppointmentId) === String(appointment._id);
              const isVideo = String(appointment.visitType).toLowerCase() === 'video';

              return (
                <div key={appointment._id || appointment.appointmentNo} className="queue-item">
                  <div className="queue-meta">
                    <div className="queue-top">
                      <span className="appointment-no">{appointment.appointmentNo}</span>
                      <span className="queue-patient">
                        {appointment.patientId?.name || appointment.patientName || 'Patient'}
                      </span>
                      {isVideo && <span className="visit-tag visit-tag-video">VIDEO</span>}
                      <span className={`status-badge status-${appointment.status}`}>
                        {appointment.status}
                      </span>
                    </div>
                    <div className="queue-sub">
                      {formatAppointmentDate(appointment.date)} at {appointment.timeSlot} &middot;{' '}
                      {isVideo ? 'Video Consultation' : 'In-Person'} &middot; Fee: ₹
                      {Math.round(Number(appointment.fee) || 0)}
                    </div>
                  </div>

                  {nextAction && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={isBusy}
                      onClick={() => handleAdvanceStatus(appointment)}
                    >
                      {isBusy ? 'Updating...' : nextAction.label}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default DoctorPanel;
