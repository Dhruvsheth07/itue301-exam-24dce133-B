import React from 'react';

/**
 * Task 1: AppointmentCard Component
 * Required props:
 * - patientName
 * - doctorName
 * - date
 * - timeSlot
 * - status (confirmed | pending | cancelled)
 */
function AppointmentCard({ patientName, doctorName, date, timeSlot, status }) {
  // Normalize status for css class mapping
  const normalizedStatus = status ? status.toLowerCase() : 'pending';

  return (
    <div className="appointment-card">
      <div className="card-header">
        <h3 className="patient-name">{patientName}</h3>
        <span className={`status-badge status ${normalizedStatus} status-${normalizedStatus}`}>
          {status}
        </span>
      </div>
      <div className="card-body">
        <p><strong>Doctor:</strong> {doctorName}</p>
        <p><strong>Date:</strong> {date}</p>
        <p><strong>Time Slot:</strong> {timeSlot}</p>
        <p><strong>Status:</strong> {status}</p>
      </div>
    </div>
  );
}

export default AppointmentCard;
