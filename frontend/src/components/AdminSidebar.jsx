import { Link, useLocation } from 'react-router-dom';

function AdminSidebar() {
  const location = useLocation();

  const isExact = (path) => location.pathname === path;
  const isDoctorsSection =
    location.pathname === '/admin/doctors' || location.pathname.endsWith('/edit');

  return (
    <aside className="admin-sidebar" aria-label="Admin navigation">
      <div className="sidebar-header">
        <span className="sidebar-badge">Admin Workspace</span>
        <h2 className="sidebar-title">Clinic Controls</h2>
      </div>

      <nav className="sidebar-nav">
        <Link
          to="/admin"
          className={`sidebar-link ${isExact('/admin') ? 'sidebar-link-active' : ''}`}
        >
          Dashboard Overview
        </Link>
        <Link
          to="/admin/doctors"
          className={`sidebar-link ${isDoctorsSection ? 'sidebar-link-active' : ''}`}
        >
          Manage Doctors
        </Link>
        <Link
          to="/admin/doctors/create"
          className={`sidebar-link ${isExact('/admin/doctors/create') ? 'sidebar-link-active' : ''}`}
        >
          Create Doctor Account
        </Link>
      </nav>
    </aside>
  );
}

export default AdminSidebar;
