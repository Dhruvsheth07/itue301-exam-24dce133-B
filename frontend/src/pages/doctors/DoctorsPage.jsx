import React, { useState, useEffect } from 'react';

/**
 * Task 4: DoctorsPage Component
 * Consumes GET /api/v1/doctors from Express API
 * Maintains exactly 3 states: data, loading, error
 */
function DoctorsPage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // Asynchronous function using async/await to fetch doctors from Express REST API
    const fetchDoctors = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch('http://localhost:5000/api/v1/doctors');

        if (!response.ok) {
          throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();

        if (result.success && Array.isArray(result.data)) {
          setData(result.data);
        } else if (Array.isArray(result)) {
          setData(result);
        } else {
          setData([]);
        }
      } catch (err) {
        setError(err.message || 'Failed to connect to backend server. Make sure backend is running on port 5000.');
      } finally {
        setLoading(false);
      }
    };

    fetchDoctors();
  }, []);

  return (
    <div className="page-container">
      <h2>Our Doctors</h2>
      <p className="page-description">
        Meet our qualified medical specialists. Doctor data retrieved dynamically from Express REST API.
      </p>

      {/* 1. Loading State */}
      {loading && (
        <div className="message-box loading-box">
          <p>Loading doctors list from API, please wait...</p>
        </div>
      )}

      {/* 2. Error State */}
      {error && !loading && (
        <div className="message-box error-box">
          <p><strong>Error loading doctors:</strong> {error}</p>
        </div>
      )}

      {/* 3. Doctor Data After Successful Request */}
      {!loading && !error && (
        <div className="doctor-list">
          {data.length === 0 ? (
            <p>No doctors found.</p>
          ) : (
            data.map((doctor) => (
              <div key={doctor.id || doctor._id || doctor.name} className="doctor-card">
                <h3>{doctor.name}</h3>
                <p><strong>Specialisation:</strong> {doctor.specialisation}</p>
                <p>
                  <strong>Availability:</strong>{' '}
                  <span className={doctor.available ? 'badge-available' : 'badge-unavailable'}>
                    {doctor.available ? 'Available' : 'Not Available'}
                  </span>
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default DoctorsPage;
