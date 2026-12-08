const STATUS_CONFIG = {
  booked: {
    label: 'Booked',
    className: 'status-badge status-booked',
  },
  'checked-in': {
    label: 'Checked-In',
    className: 'status-badge status-checked-in',
  },
  'in-consultation': {
    label: 'In Consultation',
    className: 'status-badge status-in-consultation',
  },
  completed: {
    label: 'Completed',
    className: 'status-badge status-completed',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'status-badge status-cancelled',
  },
};

/**
 * Formats an ISO string, YYYY-MM-DD date string, DD/MM/YYYY string, or Date object as DD/MM/YYYY.
 */
export function formatAppointmentDate(value) {
  if (!value) return '—';

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
      return trimmed;
    }
    const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
    }
  }

  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return String(value);
  }

  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = parsed.getFullYear();
  return `${day}/${month}/${year}`;
}

function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const normalizedStatus = String(status || '').toLowerCase().trim();
  const statusInfo = STATUS_CONFIG[normalizedStatus] || {
    label: status || 'Unknown',
    className: 'status-badge status-cancelled',
  };

  const normalizedVisitType = String(visitType || '').toLowerCase().trim();
  const isVideo = normalizedVisitType === 'video';
  const isBooked = normalizedStatus === 'booked';

  const formattedDate = formatAppointmentDate(date);
  const formattedFee =
    fee !== undefined && fee !== null && !Number.isNaN(Number(fee))
      ? `₹${Math.round(Number(fee))}`
      : '—';

  return (
    <article className="appointment-card" data-appointment-no={appointmentNo}>
      <div className="appointment-card-header">
        <div className="appointment-id-group">
          <span className="appointment-no">{appointmentNo || '—'}</span>
          {isVideo && <span className="visit-tag visit-tag-video">VIDEO</span>}
        </div>
        <span className={statusInfo.className}>{statusInfo.label}</span>
      </div>

      <div className="appointment-card-body">
        <h3 className="appointment-doctor">{doctorName || 'Assigned Doctor'}</h3>

        <dl className="appointment-details">
          <div className="detail-item">
            <dt>Date</dt>
            <dd>{formattedDate}</dd>
          </div>
          <div className="detail-item">
            <dt>Time Slot</dt>
            <dd>{timeSlot || '—'}</dd>
          </div>
          <div className="detail-item">
            <dt>Visit Type</dt>
            <dd>{isVideo ? 'Video Consultation' : 'In-Person Consultation'}</dd>
          </div>
          <div className="detail-item">
            <dt>Consultation Fee</dt>
            <dd className="appointment-fee">{formattedFee}</dd>
          </div>
        </dl>
      </div>

      {isBooked && (
        <div className="appointment-card-footer">
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() => onCancel && onCancel(appointmentNo)}
          >
            Cancel Appointment
          </button>
        </div>
      )}
    </article>
  );
}

export default AppointmentCard;
