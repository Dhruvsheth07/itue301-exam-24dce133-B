import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar.jsx';
import DoctorForm from '../components/DoctorForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { adminAPI } from '../services/api.js';

function CreateDoctor() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [createdDoctor, setCreatedDoctor] = useState(null);
  const [formResetKey, setFormResetKey] = useState(0);

  const handleCreate = async (payload) => {
    setSubmitting(true);
    setServerError('');
    setCreatedDoctor(null);

    try {
      const response = await adminAPI.createDoctor(payload, token);
      const created = response.data?.doctor || {
        name: payload.name,
        email: payload.email,
      };
      setCreatedDoctor(created);
      setFormResetKey((k) => k + 1);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setServerError(
        err.response?.data?.message || 'Unable to create doctor account. Please try again.'
      );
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
            <h1 className="page-title">Create Doctor Account</h1>
            <p className="page-subtitle">
              Provision both a doctor login account and a clinic specialist profile atomically.
            </p>
          </div>
          <Link to="/admin/doctors" className="btn btn-outline">
            Back to Manage Doctors
          </Link>
        </div>

        {createdDoctor && (
          <div className="alert alert-success" role="status">
            <div>
              <strong>Doctor account created successfully.</strong>
              <div style={{ marginTop: '0.25rem' }}>
                Name: <strong>{createdDoctor.name}</strong> &middot; Email:{' '}
                <strong>{createdDoctor.email}</strong>
              </div>
            </div>
            <Link to="/admin/doctors" className="btn btn-outline btn-sm">
              View Doctors Directory
            </Link>
          </div>
        )}

        <div className="card">
          <DoctorForm
            key={formResetKey}
            mode="create"
            onSubmit={handleCreate}
            submitting={submitting}
            serverError={serverError}
          />
        </div>
      </div>
    </section>
  );
}

export default CreateDoctor;
