import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getDashboardPath } from '../components/ProtectedRoute.jsx';
import { authAPI } from '../services/api.js';

function LoginPage() {
  const { isAuthenticated, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={getDashboardPath(role)} replace />;
  }

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (mode === 'register' && trimmedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'register' && !/^\d{10}$/.test(trimmedPhone)) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (mode === 'register' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);

    try {
      const response =
        mode === 'register'
          ? await authAPI.register({
              name: trimmedName,
              email: trimmedEmail,
              phone: trimmedPhone,
              password,
            })
          : await authAPI.login({ email: trimmedEmail, password });

      const payload = response.data?.data || response.data || {};
      const authUser = payload.user || {
        name: trimmedName || trimmedEmail.split('@')[0],
        email: trimmedEmail,
        role: payload.role || 'patient',
      };
      const authToken = payload.token;
      const authRole = payload.role || authUser.role || 'patient';

      if (!authToken) {
        setError('Invalid authentication response from server.');
        return;
      }

      login(authUser, authToken, authRole);
      navigate(getDashboardPath(authRole), { replace: true });
    } catch (err) {
      const serverMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Unable to authenticate. Please verify your credentials and ensure the backend server is running.';
      setError(serverMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="container auth-layout">
      <div className="auth-hero">
        <span className="hero-badge">Multi-Speciality Clinic Management</span>
        <h1 className="hero-title">Streamlined care scheduling with MediSlot</h1>
        <p className="hero-description">
          Book in-person or video consultations across specialities, receive instant
          appointment numbers, and manage your clinic visits in one secure portal.
        </p>

        <ul className="hero-features">
          <li>Real-time doctor availability &amp; structured 30-minute clinic slots</li>
          <li>20% fee savings automatically applied on video consultations</li>
          <li>Live status tracking from booking through consultation completion</li>
        </ul>
      </div>

      <div className="card">
        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab ${mode === 'login' ? 'auth-tab-active' : ''}`}
            onClick={() => handleModeChange('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-tab ${mode === 'register' ? 'auth-tab-active' : ''}`}
            onClick={() => handleModeChange('register')}
          >
            Patient Register
          </button>
        </div>

        <h2 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>
          {mode === 'login' ? 'Welcome back' : 'Create a patient account'}
        </h2>
        <p className="page-subtitle" style={{ marginBottom: '1.25rem' }}>
          {mode === 'login'
            ? 'Sign in with your clinic credentials to continue.'
            : 'Register to book and manage your clinic appointments.'}
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="auth-name" className="form-label">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                className="form-control"
                placeholder="e.g. Dhruv Sheth"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="auth-email" className="form-label">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              className="form-control"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="auth-phone" className="form-label">
                Phone Number (10 digits)
              </label>
              <input
                id="auth-phone"
                type="tel"
                className="form-control"
                placeholder="9876543210"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="auth-password" className="form-label">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className="form-control"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="auth-confirm-password" className="form-label">
                Confirm Password
              </label>
              <input
                id="auth-confirm-password"
                type="password"
                className="form-control"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In to MediSlot'
                : 'Create Account'}
          </button>
        </form>
      </div>
    </section>
  );
}

export default LoginPage;
