import { Link } from 'react-router-dom';

function DoctorTable({
  doctors,
  onView,
  onToggleAvailability,
  onToggleAccountStatus,
  busyDoctorId,
}) {
  if (!doctors || doctors.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon" aria-hidden="true">
          Dr
        </div>
        <h2 className="empty-title">No doctors match your filters</h2>
        <p className="empty-description">
          Adjust your search query or filters, or create a new doctor account.
        </p>
        <Link to="/admin/doctors/create" className="btn btn-primary">
          + Create Doctor Account
        </Link>
      </div>
    );
  }

  return (
    <div className="table-card">
      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>Doctor Name</th>
              <th>Email</th>
              <th>Specialization</th>
              <th>Phone</th>
              <th>Fee</th>
              <th>Availability</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {doctors.map((doctor) => {
              const id = doctor._id;
              const isActive = doctor.isActive !== false && doctor.accountActive !== false;
              const isBusy = String(busyDoctorId) === String(id);

              return (
                <tr key={id} className={!isActive ? 'table-row-muted' : ''}>
                  <td>
                    <div className="table-primary-text">{doctor.name}</div>
                    {!isActive && <span className="status-badge status-cancelled">Deactivated</span>}
                  </td>
                  <td>{doctor.email || doctor.userId?.email || '—'}</td>
                  <td>{doctor.specialization}</td>
                  <td>{doctor.phone || doctor.userId?.phone || '—'}</td>
                  <td className="appointment-fee">₹{doctor.consultationFee}</td>
                  <td>
                    <span
                      className={`status-badge ${
                        doctor.isAvailable && isActive ? 'status-completed' : 'status-cancelled'
                      }`}
                    >
                      {!isActive ? 'Inactive' : doctor.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => onView && onView(doctor)}
                      >
                        View
                      </button>
                      <Link to={`/admin/doctors/${id}/edit`} className="btn btn-outline btn-xs">
                        Edit
                      </Link>
                      {isActive && (
                        <button
                          type="button"
                          className="btn btn-outline btn-xs"
                          disabled={isBusy}
                          onClick={() => onToggleAvailability && onToggleAvailability(doctor)}
                        >
                          {doctor.isAvailable ? 'Set Unavailable' : 'Set Available'}
                        </button>
                      )}
                      <button
                        type="button"
                        className={`btn btn-xs ${
                          isActive ? 'btn-danger-outline' : 'btn-outline'
                        }`}
                        disabled={isBusy}
                        onClick={() =>
                          onToggleAccountStatus && onToggleAccountStatus(doctor, !isActive)
                        }
                      >
                        {isActive ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default DoctorTable;
