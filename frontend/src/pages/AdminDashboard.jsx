import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar.jsx';
import Loading from '../components/Loading.jsx';
import { formatAppointmentDate } from '../components/AppointmentCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { adminAPI } from '../services/api.js';

function AdminDashboard() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    totalPatients: 0,
    totalDoctors: 0,
    totalAppointments: 0,
    availableDoctors: 0,
    unavailableDoctors: 0,
  });
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await adminAPI.getStats(token);
      const data = response.data || {};
      if (data.stats) {
        setStats(data.stats);
      }
      setRecentAppointments(Array.isArray(data.recentAppointments) ? data.recentAppointments : []);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.response?.data?.message || 'Unable to load admin dashboard statistics.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <section className="container admin-layout">
      <AdminSidebar />

      <div className="admin-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Admin Dashboard</h1>
            <p className="page-subtitle">
              Clinic-wide overview of patients, medical specialists, and recent bookings.
            </p>
          </div>
          <Link to="/admin/doctors/create" className="btn btn-primary">
            + Create Doctor Account
          </Link>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadDashboard}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <Loading message="Loading clinic statistics..." />
        ) : (
          <>
            <div className="stats-grid stats-grid-5">
              <div className="stat-card">
                <div className="stat-label">Total Patients</div>
                <div className="stat-value">{stats.totalPatients}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Total Doctors</div>
                <div className="stat-value">{stats.totalDoctors}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Total Appointments</div>
                <div className="stat-value">{stats.totalAppointments}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Available Doctors</div>
                <div className="stat-value text-success">{stats.availableDoctors}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Unavailable Doctors</div>
                <div className="stat-value text-muted">{stats.unavailableDoctors}</div>
              </div>
            </div>

            <div className="card">
              <div className="section-header">
                <div>
                  <h2 style={{ fontSize: '1.15rem' }}>Recent Appointments</h2>
                  <p className="field-hint">Latest patient consultations scheduled across the clinic</p>
                </div>
                <Link to="/admin/doctors" className="btn btn-outline btn-sm">
                  Manage Doctors
                </Link>
              </div>

              {recentAppointments.length === 0 ? (
                <div className="empty-state" style={{ marginTop: '1rem' }}>
                  <div className="empty-icon" aria-hidden="true">
                    +
                  </div>
                  <h3 className="empty-title">No appointments recorded yet</h3>
                  <p className="empty-description">
                    Patient bookings will appear here automatically as appointments are created.
                  </p>
                </div>
              ) : (
                <div className="table-responsive" style={{ marginTop: '1rem' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Appointment No</th>
                        <th>Patient</th>
                        <th>Doctor</th>
                        <th>Date &amp; Slot</th>
                        <th>Visit Type</th>
                        <th>Fee</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentAppointments.map((appt) => (
                        <tr key={appt._id || appt.appointmentNo}>
                          <td>
                            <span className="appointment-no">{appt.appointmentNo}</span>
                          </td>
                          <td>{appt.patientId?.name || 'Patient'}</td>
                          <td>
                            <div>{appt.doctorId?.name || 'Doctor'}</div>
                            <span className="field-hint">{appt.doctorId?.specialization || ''}</span>
                          </td>
                          <td>
                            {formatAppointmentDate(appt.date)} &middot; {appt.timeSlot}
                          </td>
                          <td>
                            {String(appt.visitType).toLowerCase() === 'video' ? (
                              <span className="visit-tag visit-tag-video">VIDEO</span>
                            ) : (
                              'in-person'
                            )}
                          </td>
                          <td className="appointment-fee">₹{appt.fee}</td>
                          <td>
                            <span className={`status-badge status-${appt.status}`}>
                              {appt.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export default AdminDashboard;
