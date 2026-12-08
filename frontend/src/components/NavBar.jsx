import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function NavBar() {
  const { user, role, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const isActive = (path) => location.pathname === path;

  const brandDestination = isAuthenticated
    ? role === 'doctor'
      ? '/doctor'
      : '/book'
    : '/';

  return (
    <header className="navbar">
      <div className="navbar-inner container">
        <Link to={brandDestination} className="navbar-brand">
          <span className="brand-mark" aria-hidden="true">
            +
          </span>
          <span className="brand-text">
            <span className="brand-name">MediSlot</span>
            <span className="brand-subtitle">Clinic Portal</span>
          </span>
        </Link>

        <nav className="navbar-links" aria-label="Main navigation">
          {isAuthenticated ? (
            <>
              <Link
                to="/book"
                className={`nav-link ${isActive('/book') ? 'nav-link-active' : ''}`}
              >
                Book Appointment
              </Link>
              <Link
                to="/my-appointments"
                className={`nav-link ${isActive('/my-appointments') ? 'nav-link-active' : ''}`}
              >
                My Appointments
              </Link>
              {role === 'doctor' && (
                <Link
                  to="/doctor"
                  className={`nav-link ${isActive('/doctor') ? 'nav-link-active' : ''}`}
                >
                  Doctor Panel
                </Link>
              )}
            </>
          ) : (
            <Link
              to="/"
              className={`nav-link ${isActive('/') ? 'nav-link-active' : ''}`}
            >
              Sign In
            </Link>
          )}
        </nav>

        {isAuthenticated && (
          <div className="navbar-user">
            <div className="user-meta">
              <span className="user-name">{user?.name || user?.email || 'User'}</span>
              <span className="user-role">{role || 'patient'}</span>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

export default NavBar;
