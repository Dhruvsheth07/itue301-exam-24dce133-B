import React from 'react';
import { NavLink } from 'react-router-dom';

/**
 * Task 2: Navigation Component
 * Provides seamless client-side routing links to /, /doctors, and /booking
 */
function Navigation() {
  return (
    <nav className="navbar">
      <div className="nav-brand">MedCare Plus</div>
      <ul className="nav-links">
        <li>
          <NavLink to="/" className={({ isActive }) => (isActive ? 'active' : '')}>
            Home
          </NavLink>
        </li>
        <li>
          <NavLink to="/doctors" className={({ isActive }) => (isActive ? 'active' : '')}>
            Doctors
          </NavLink>
        </li>
        <li>
          <NavLink to="/booking" className={({ isActive }) => (isActive ? 'active' : '')}>
            Book Appointment
          </NavLink>
        </li>
      </ul>
    </nav>
  );
}

export default Navigation;
