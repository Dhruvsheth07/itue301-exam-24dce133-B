import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar.jsx';
import DoctorForm from '../components/DoctorForm.jsx';
import Loading from '../components/Loading.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { adminAPI } from '../services/api.js';

function EditDoctor() {
  const { id } = useParams();
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fetchDoctor = useCallback(async () => {
    setLoading(true);
    setLoadError('');

    try {
      const response = await adminAPI.getDoctorById(id, token);
      setDoctor(response.data?.doctor || null);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setLoadError(err.response?.data?.message || 'Unable to load doctor profile.');
    } finally {
      setLoading(false);
    }
  }, [id, token, logout, navigate]);

  useEffect(() => {
    fetchDoctor();
  }, [fetchDoctor]);

  const handleUpdate = async (payload) => {
    setSubmitting(true);
    setServerError('');
    setSuccessMsg('');

    try {
      const response = await adminAPI.updateDoctor(id, payload, token);
      if (response.data?.doctor) {
        setDoctor(response.data.doctor);
      }
      setSuccessMsg('Doctor profile updated successfully.');
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setServerError(err.response?.data?.message || 'Unable to update doctor details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="container admin-layout">
      <AdminSidebar />

      <div className="admin-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Edit Doctor Profile</h1>
            <p className="page-subtitle">
              Update specialist details, consultation fee, phone number, and availability.
            </p>
          </div>
          <Link to="/admin/doctors" className="btn btn-outline">
            Back to Manage Doctors
          </Link>
        </div>

        {loadError && (
          <div className="alert alert-error" role="alert">
            <span>{loadError}</span>
          </div>
        )}

        {successMsg && (
          <div className="alert alert-success" role="status">
            <span>{successMsg}</span>
            <Link to="/admin/doctors" className="btn btn-outline btn-sm">
              Return to Directory
            </Link>
          </div>
        )}

        {loading ? (
          <Loading message="Loading doctor details..." />
        ) : (
          doctor && (
            <div className="card">
              <DoctorForm
                key={`${doctor._id}-${doctor.updatedAt || ''}`}
                mode="edit"
                initialValues={{
                  name: doctor.name,
                  email: doctor.email || doctor.userId?.email,
                  phone: doctor.phone || doctor.userId?.phone,
                  specialization: doctor.specialization,
                  consultationFee: doctor.consultationFee,
                  isAvailable: doctor.isAvailable,
                  isActive: doctor.isActive !== false && doctor.accountActive !== false,
                }}
                onSubmit={handleUpdate}
                submitting={submitting}
                serverError={serverError}
              />
            </div>
          )
        )}
      </div>
    </section>
  );
}

export default EditDoctor;
