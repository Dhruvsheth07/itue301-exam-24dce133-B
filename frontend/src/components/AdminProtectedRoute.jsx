import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getDashboardPath } from './ProtectedRoute.jsx';

function AdminProtectedRoute({ children }) {
  const { isAuthenticated, role } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  if (role !== 'admin') {
    return <Navigate to={getDashboardPath(role)} replace />;
  }

  return children;
}

export default AdminProtectedRoute;
