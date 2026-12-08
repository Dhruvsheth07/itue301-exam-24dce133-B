import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar.jsx';
import DoctorTable from '../components/DoctorTable.jsx';
import Loading from '../components/Loading.jsx';
import { formatAppointmentDate } from '../components/AppointmentCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { adminAPI } from '../services/api.js';

const PAGE_SIZE = 6;

function AdminDoctors() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Search, filter, and pagination state
  const [search, setSearch] = useState('');
  const [specializationFilter, setSpecializationFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  const [busyDoctorId, setBusyDoctorId] = useState('');
  const [viewedDoctor, setViewedDoctor] = useState(null);
  const [confirmDoctor, setConfirmDoctor] = useState(null);

  const fetchDoctors = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await adminAPI.getDoctors({}, token);
      setDoctors(Array.isArray(response.data?.doctors) ? response.data.doctors : []);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.response?.data?.message || 'Unable to load doctors list.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const specializations = Array.from(
    new Set(doctors.map((doc) => doc.specialization).filter(Boolean))
  ).sort();

  const filteredDoctors = doctors.filter((doc) => {
    const query = search.trim().toLowerCase();
    const matchesSearch =
      !query ||
      String(doc.name || '').toLowerCase().includes(query) ||
      String(doc.email || '').toLowerCase().includes(query);

    const matchesSpec =
      specializationFilter === 'all' || doc.specialization === specializationFilter;

    const isActive = doc.isActive !== false && doc.accountActive !== false;
    const effectivelyAvailable = isActive && Boolean(doc.isAvailable);
    const matchesAvail =
      availabilityFilter === 'all' ||
      (availabilityFilter === 'available' && effectivelyAvailable) ||
      (availabilityFilter === 'unavailable' && !effectivelyAvailable);

    return matchesSearch && matchesSpec && matchesAvail;
  });

  const totalPages = Math.max(1, Math.ceil(filteredDoctors.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedDoctors = filteredDoctors.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleToggleAvailability = async (doctor) => {
    setBusyDoctorId(doctor._id);
    setError('');
    setFeedback('');

    try {
      const res = await adminAPI.updateDoctor(
        doctor._id,
        { isAvailable: !doctor.isAvailable },
        token
      );
      const updated = res.data?.doctor;
      if (updated) {
        setDoctors((prev) => prev.map((d) => (d._id === updated._id ? updated : d)));
        setFeedback(
          `${updated.name} marked as ${updated.isAvailable ? 'available' : 'unavailable'}.`
        );
      }
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.response?.data?.message || 'Unable to update doctor availability.');
    } finally {
      setBusyDoctorId('');
    }
  };

  const handleAccountStatusRequest = (doctor, shouldActivate) => {
    if (!shouldActivate) {
      setConfirmDoctor(doctor);
      return;
    }
    executeAccountStatusChange(doctor, true);
  };

  const executeAccountStatusChange = async (doctor, shouldActivate) => {
    setBusyDoctorId(doctor._id);
    setConfirmDoctor(null);
    setError('');
    setFeedback('');

    try {
      const res = shouldActivate
        ? await adminAPI.updateDoctor(doctor._id, { isActive: true, isAvailable: true }, token)
        : await adminAPI.deactivateDoctor(doctor._id, token);

      const updated = res.data?.doctor;
      if (updated) {
        setDoctors((prev) => prev.map((d) => (d._id === updated._id ? updated : d)));
        setFeedback(
          shouldActivate
            ? `${updated.name}'s account has been reactivated.`
            : `${updated.name}'s account has been safely deactivated.`
        );
      }
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.response?.data?.message || 'Unable to update doctor account status.');
    } finally {
      setBusyDoctorId('');
    }
  };

  return (
    <section className="container admin-layout">
      <AdminSidebar />

      <div className="admin-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Manage Doctors</h1>
            <p className="page-subtitle">
              Search specialists, edit fees or profiles, toggle availability, and manage doctor
              accounts.
            </p>
          </div>
          <Link to="/admin/doctors/create" className="btn btn-primary">
            + Create Doctor Account
          </Link>
        </div>

        <div className="filters-bar">
          <div className="form-group filter-field">
            <label htmlFor="admin-doctor-search" className="form-label">
              Search Doctor Name
            </label>
            <input
              id="admin-doctor-search"
              type="search"
              className="form-control"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          <div className="form-group filter-field">
            <label htmlFor="admin-spec-filter" className="form-label">
              Specialization
            </label>
            <select
              id="admin-spec-filter"
              className="form-control"
              value={specializationFilter}
              onChange={(e) => {
                setSpecializationFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="all">All Specializations</option>
              {specializations.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group filter-field">
            <label htmlFor="admin-avail-filter" className="form-label">
              Availability
            </label>
            <select
              id="admin-avail-filter"
              className="form-control"
              value={availabilityFilter}
              onChange={(e) => {
                setAvailabilityFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="all">All</option>
              <option value="available">Available</option>
              <option value="unavailable">Unavailable / Inactive</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        {feedback && (
          <div className="alert alert-success" role="status">
            <span>{feedback}</span>
          </div>
        )}

        {loading ? (
          <Loading message="Loading doctor directory..." />
        ) : (
          <>
            <DoctorTable
              doctors={paginatedDoctors}
              onView={setViewedDoctor}
              onToggleAvailability={handleToggleAvailability}
              onToggleAccountStatus={handleAccountStatusRequest}
              busyDoctorId={busyDoctorId}
            />

            {totalPages > 1 && (
              <div className="pagination-bar">
                <span className="field-hint">
                  Page {safePage} of {totalPages} ({filteredDoctors.length} doctors)
                </span>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {viewedDoctor && (
          <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Doctor details">
            <div className="modal-card">
              <div className="section-header" style={{ marginBottom: '1rem' }}>
                <h2 style={{ fontSize: '1.2rem' }}>{viewedDoctor.name}</h2>
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  onClick={() => setViewedDoctor(null)}
                >
                  Close
                </button>
              </div>
              <div className="summary-rows">
                <div className="summary-row">
                  <span>Email</span>
                  <strong>{viewedDoctor.email || '—'}</strong>
                </div>
                <div className="summary-row">
                  <span>Phone</span>
                  <strong>{viewedDoctor.phone || '—'}</strong>
                </div>
                <div className="summary-row">
                  <span>Specialization</span>
                  <strong>{viewedDoctor.specialization}</strong>
                </div>
                <div className="summary-row">
                  <span>Consultation Fee</span>
                  <strong>₹{viewedDoctor.consultationFee}</strong>
                </div>
                <div className="summary-row">
                  <span>Global Availability</span>
                  <strong>{viewedDoctor.isAvailable ? 'Available' : 'Unavailable'}</strong>
                </div>
                <div className="summary-row">
                  <span>Account Status</span>
                  <strong>
                    {viewedDoctor.isActive !== false ? 'Active' : 'Deactivated'}
                  </strong>
                </div>
                <div className="summary-row">
                  <span>Marked Leave Dates</span>
                  <strong>
                    {Array.isArray(viewedDoctor.unavailableDates) &&
                    viewedDoctor.unavailableDates.length > 0
                      ? viewedDoctor.unavailableDates
                          .map((d) => formatAppointmentDate(d))
                          .join(', ')
                      : 'None'}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {confirmDoctor && (
          <div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Confirm doctor deactivation"
          >
            <div className="modal-card">
              <h2 style={{ fontSize: '1.15rem', marginBottom: '0.5rem' }}>
                Deactivate Doctor Account?
              </h2>
              <p className="page-subtitle" style={{ marginBottom: '1.25rem' }}>
                Deactivating <strong>{confirmDoctor.name}</strong> prevents login and new
                bookings while preserving all historical patient appointments.
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setConfirmDoctor(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  onClick={() => executeAccountStatusChange(confirmDoctor, false)}
                >
                  Confirm Deactivate
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default AdminDoctors;
