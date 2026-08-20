import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navigation from './components/Navigation';
import HomePage from './pages/HomePage';
import DoctorsPage from './pages/doctors/DoctorsPage';
import BookingPage from './pages/booking/BookingPage';
import './App.css';

/**
 * Task 2: React Router Setup
 * Configures exact required routes:
 * /        -> HomePage
 * /doctors -> DoctorsPage
 * /booking -> BookingPage
 */
function App() {
  return (
    <Router>
      <div className="app-container">
        {/* Navigation Header */}
        <Navigation />

        {/* Main Content View */}
        <main className="main-content">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/doctors" element={<DoctorsPage />} />
            <Route path="/booking" element={<BookingPage />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
