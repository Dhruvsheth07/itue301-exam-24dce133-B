import { useState } from 'react';

const SPECIALIZATION_SUGGESTIONS = [
  'General Physician',
  'Cardiology',
  'Dermatology',
  'Orthopedics',
  'Neurology',
  'Pediatrics',
  'ENT',
];

function DoctorForm({
  mode = 'create',
  initialValues = {},
  onSubmit,
  submitting = false,
  serverError = '',
}) {
  const [name, setName] = useState(initialValues.name || '');
  const [email, setEmail] = useState(initialValues.email || '');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState(initialValues.phone || '');
  const [specialization, setSpecialization] = useState(initialValues.specialization || '');
  const [consultationFee, setConsultationFee] = useState(
    initialValues.consultationFee !== undefined ? String(initialValues.consultationFee) : '500'
  );
  const [isAvailable, setIsAvailable] = useState(
    initialValues.isAvailable !== undefined ? Boolean(initialValues.isAvailable) : true
  );
  const [isActive, setIsActive] = useState(
    initialValues.isActive !== undefined ? Boolean(initialValues.isActive) : true
  );
  const [validationError, setValidationError] = useState('');

  const handleFormSubmit = (event) => {
    event.preventDefault();
    setValidationError('');

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();
    const trimmedSpec = specialization.trim();
    const feeNumber = Number(consultationFee);

    if (trimmedName.length < 2) {
      setValidationError('Doctor full name must be at least 2 characters.');
      return;
    }

    if (mode === 'create') {
      if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setValidationError('Please enter a valid email address.');
        return;
      }
      if (!password || password.length < 6) {
        setValidationError('Initial password must be at least 6 characters.');
        return;
      }
    }

    if (!/^\d{10}$/.test(trimmedPhone)) {
      setValidationError('Phone number must be exactly 10 digits.');
      return;
    }

    if (!trimmedSpec) {
      setValidationError('Medical specialization is required.');
      return;
    }

    if (Number.isNaN(feeNumber) || feeNumber < 100 || feeNumber > 5000) {
      setValidationError('Consultation fee must be between ₹100 and ₹5000.');
      return;
    }

    const payload =
      mode === 'create'
        ? {
            name: trimmedName,
            email: trimmedEmail,
            password,
            phone: trimmedPhone,
            specialization: trimmedSpec,
            consultationFee: feeNumber,
            isAvailable,
          }
        : {
            name: trimmedName,
            phone: trimmedPhone,
            specialization: trimmedSpec,
            consultationFee: feeNumber,
            isAvailable,
            isActive,
          };

    onSubmit(payload);
  };

  const displayError = validationError || serverError;

  return (
    <form className="form-stack" onSubmit={handleFormSubmit} noValidate>
      {displayError && (
        <div className="alert alert-error" role="alert">
          <span>{displayError}</span>
        </div>
      )}

      <div className="form-grid-2">
        <div className="form-group">
          <label htmlFor="doc-name" className="form-label">
            Doctor Full Name
          </label>
          <input
            id="doc-name"
            type="text"
            className="form-control"
            placeholder="e.g. Dr. Rahul Shah"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="doc-email" className="form-label">
            Email Address
          </label>
          <input
            id="doc-email"
            type="email"
            className="form-control"
            placeholder="doctor@medislot.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={mode === 'edit'}
            required={mode === 'create'}
          />
        </div>
      </div>

      <div className="form-grid-2">
        {mode === 'create' && (
          <div className="form-group">
            <label htmlFor="doc-password" className="form-label">
              Initial Password
            </label>
            <input
              id="doc-password"
              type="password"
              className="form-control"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
        )}

        <div className="form-group">
          <label htmlFor="doc-phone" className="form-label">
            Phone Number (10 digits)
          </label>
          <input
            id="doc-phone"
            type="tel"
            className="form-control"
            placeholder="9876543210"
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="form-grid-2">
        <div className="form-group">
          <label htmlFor="doc-specialization" className="form-label">
            Medical Specialization
          </label>
          <input
            id="doc-specialization"
            type="text"
            list="specialization-options"
            className="form-control"
            placeholder="e.g. Cardiology"
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            required
          />
          <datalist id="specialization-options">
            {SPECIALIZATION_SUGGESTIONS.map((spec) => (
              <option key={spec} value={spec} />
            ))}
          </datalist>
        </div>

        <div className="form-group">
          <label htmlFor="doc-fee" className="form-label">
            Consultation Fee (₹100 – ₹5000)
          </label>
          <input
            id="doc-fee"
            type="number"
            min={100}
            max={5000}
            className="form-control"
            value={consultationFee}
            onChange={(e) => setConsultationFee(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="form-grid-2">
        <label className="checkbox-card">
          <input
            type="checkbox"
            checked={isAvailable}
            onChange={(e) => setIsAvailable(e.target.checked)}
          />
          <span>
            <strong>Initial Availability: {isAvailable ? 'Available' : 'Unavailable'}</strong>
            <span className="field-hint" style={{ display: 'block' }}>
              Controls whether patients can book slots with this doctor.
            </span>
          </span>
        </label>

        {mode === 'edit' && (
          <label className="checkbox-card">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            <span>
              <strong>Account Status: {isActive ? 'Active' : 'Deactivated'}</strong>
              <span className="field-hint" style={{ display: 'block' }}>
                Deactivated accounts cannot sign in or accept new appointments.
              </span>
            </span>
          </label>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting
            ? 'Saving...'
            : mode === 'create'
              ? 'Create Doctor Account'
              : 'Save Doctor Changes'}
        </button>
      </div>
    </form>
  );
}

export default DoctorForm;
