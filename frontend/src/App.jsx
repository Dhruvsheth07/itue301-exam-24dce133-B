import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import NavBar from './components/NavBar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AdminProtectedRoute from './components/AdminProtectedRoute.jsx';
import Loading from './components/Loading.jsx';
import LoginPage from './pages/LoginPage.jsx';
import BookAppointmentPage from './pages/BookAppointmentPage.jsx';
import MyAppointmentsPage from './pages/MyAppointmentsPage.jsx';

// Lazy-load DoctorPanel and Admin Panel pages separately
const DoctorPanel = lazy(() => import('./pages/DoctorPanel.jsx'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard.jsx'));
const AdminDoctors = lazy(() => import('./pages/AdminDoctors.jsx'));
const CreateDoctor = lazy(() => import('./pages/CreateDoctor.jsx'));
const EditDoctor = lazy(() => import('./pages/EditDoctor.jsx'));

function App() {
  return (
    <div className="app-shell">
      <NavBar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route
            path="/book"
            element={
              <ProtectedRoute>
                <BookAppointmentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-appointments"
            element={
              <ProtectedRoute>
                <MyAppointmentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor"
            element={
              <ProtectedRoute allowedRoles={['doctor']}>
                <Suspense fallback={<Loading fullPage message="Loading doctor tools…" />}>
                  <DoctorPanel />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <AdminProtectedRoute>
                <Suspense fallback={<Loading fullPage message="Loading admin dashboard…" />}>
                  <AdminDashboard />
                </Suspense>
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/doctors"
            element={
              <AdminProtectedRoute>
                <Suspense fallback={<Loading fullPage message="Loading admin tools…" />}>
                  <AdminDoctors />
                </Suspense>
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/doctors/create"
            element={
              <AdminProtectedRoute>
                <Suspense fallback={<Loading fullPage message="Loading doctor form…" />}>
                  <CreateDoctor />
                </Suspense>
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/doctors/:id/edit"
            element={
              <AdminProtectedRoute>
                <Suspense fallback={<Loading fullPage message="Loading doctor editor…" />}>
                  <EditDoctor />
                </Suspense>
              </AdminProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
