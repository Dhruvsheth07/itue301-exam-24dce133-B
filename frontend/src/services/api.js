import axios from 'axios';

const AUTH_STORAGE_KEY = 'medislot_auth';

// Configured backend base URL from Vite environment variable
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

/**
 * Reads stored JWT token safely from localStorage.
 */
export function getStoredToken() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.token || null;
  } catch {
    return null;
  }
}

// Attach Authorization: Bearer <token> header automatically when a token exists
api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

const authHeader = (token) =>
  token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;

export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (payload) => api.post('/auth/register', payload),
};

export const doctorAPI = {
  getDoctors: () => api.get('/doctors'),
  getMyProfile: (token) => api.get('/doctors/me', authHeader(token)),
  getMyAvailability: (token) => api.get('/doctors/me/availability', authHeader(token)),
  updateMyAvailability: (isAvailable, token) =>
    api.patch('/doctors/me/availability', { isAvailable }, authHeader(token)),
  addUnavailableDate: (payload, token) =>
    api.post('/doctors/me/unavailable-dates', payload, authHeader(token)),
  removeUnavailableDate: (date, token) =>
    api.delete(`/doctors/me/unavailable-dates/${encodeURIComponent(date)}`, authHeader(token)),
  getMyAppointments: (token) => api.get('/doctors/me/appointments', authHeader(token)),
};

export const appointmentAPI = {
  getMyAppointments: (token) => api.get('/appointments/my', authHeader(token)),
  bookAppointment: (payload, token) => api.post('/appointments', payload, authHeader(token)),
  cancelAppointment: (id, token) => api.patch(`/appointments/${id}/cancel`, {}, authHeader(token)),
  updateStatus: (id, status, token) =>
    api.patch(`/appointments/${id}/status`, { status }, authHeader(token)),
};

export const adminAPI = {
  getStats: (token) => api.get('/admin/stats', authHeader(token)),
  getDoctors: (params, token) =>
    api.get('/admin/doctors', { ...(authHeader(token) || {}), params }),
  getDoctorById: (id, token) => api.get(`/admin/doctors/${id}`, authHeader(token)),
  createDoctor: (payload, token) => api.post('/admin/doctors', payload, authHeader(token)),
  updateDoctor: (id, payload, token) =>
    api.patch(`/admin/doctors/${id}`, payload, authHeader(token)),
  deactivateDoctor: (id, token) =>
    api.delete(`/admin/doctors/${id}`, authHeader(token)),
};

export default api;
