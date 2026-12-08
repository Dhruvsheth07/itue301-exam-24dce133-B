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

export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (payload) => api.post('/auth/register', payload),
};

export const doctorAPI = {
  getDoctors: () => api.get('/doctors'),
};

const authHeader = (token) =>
  token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;

export const appointmentAPI = {
  getMyAppointments: (token) => api.get('/appointments/my', authHeader(token)),
  bookAppointment: (payload, token) => api.post('/appointments', payload, authHeader(token)),
  cancelAppointment: (id, token) => api.patch(`/appointments/${id}/cancel`, {}, authHeader(token)),
};

export default api;
