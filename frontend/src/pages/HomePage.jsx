import React from 'react';
import { Link } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';

/**
 * Task 1 & 2: HomePage
 * - MedCare Plus & Hospital Appointment System headings
 * - Welcome message
 * - Quick action links (View Doctors, Book Appointment)
 * - Demonstrates AppointmentCard component receiving props (confirmed, pending, cancelled)
 */
function HomePage() {
  // Sample appointments demonstrating parent-to-child prop passing
  const sampleAppointments = [
    {
      id: 1,
      patientName: 'Dhruv',
      doctorName: 'Dr. Patel',
      date: '2026-08-20',
      timeSlot: '10:00 AM',
      status: 'confirmed'
    },
    {
      id: 2,
      patientName: 'Alice Smith',
      doctorName: 'Dr. Sarah Jenkins',
      date: '2026-08-22',
      timeSlot: '02:30 PM',
      status: 'pending'
    },
    {
      id: 3,
      patientName: 'David Brown',
      doctorName: 'Dr. Emily Rodriguez',
      date: '2026-08-24',
      timeSlot: '11:15 AM',
      status: 'cancelled'
    }
  ];

  return (
    <div className="page-container">
      <div className="hero-section">
        <h1>MedCare Plus</h1>
        <h2>Hospital Appointment System</h2>
        <p className="welcome-message">
          Welcome to MedCare Plus Hospital Appointment System. We provide seamless healthcare management,
          enabling patients to find specialist doctors and book medical consultations effortlessly.
        </p>

        <div className="quick-actions">
          <Link to="/doctors" className="btn btn-primary">View Doctors</Link>
          <Link to="/booking" className="btn btn-secondary">Book Appointment</Link>
        </div>
      </div>

      <section className="section-block">
        <h3>Sample Appointments</h3>
        <p>Demonstrating AppointmentCard props with all three statuses (confirmed, pending, cancelled):</p>
        <div className="card-grid">
          {sampleAppointments.map((item) => (
            <AppointmentCard
              key={item.id}
              patientName={item.patientName}
              doctorName={item.doctorName}
              date={item.date}
              timeSlot={item.timeSlot}
              status={item.status}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

export default HomePage;
