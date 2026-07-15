import axios from 'axios';

/* 
 * API URL is resolved automatically:
 * - In production: uses the same origin (/api)  
 * - In development: set VITE_API_URL in .env (e.g., VITE_API_URL=http://localhost:5000/api)
 * - Fallback: /api (works when frontend is served from same server)
 */
const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' }
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bogu_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('bogu_token');
      localStorage.removeItem('bogu_user');
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/dashboard/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  googleAuth: (accessToken) => api.post('/auth/google', { accessToken }),
  getMe: () => api.get('/auth/me'),
  getStaff: () => api.get('/auth/staff'),
  updateStaff: (id, data) => api.put(`/auth/staff/${id}`, data),
  changePassword: (data) => api.put('/auth/change-password', data),
  uploadProfileImage: (formData) => api.put('/auth/profile-image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  updateSecurity: (data) => api.put('/auth/security-settings', data),
  getLoginHistory: () => api.get('/auth/login-history'),
  updateProfile: (data) => api.put('/auth/update-profile', data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data) => api.post('/auth/reset-password', data),
};

// Patients
export const patientAPI = {
  getAll: (params) => api.get('/patients', { params }),
  getOne: (id) => api.get(`/patients/${id}`),
  create: (data) => api.post('/patients', data),
  update: (id, data) => api.put(`/patients/${id}`, data),
  delete: (id) => api.delete(`/patients/${id}`),
  getHistory: (id) => api.get(`/patients/${id}/history`),
};

// Lab Tests
export const labTestAPI = {
  getAll: (params) => api.get('/lab-tests', { params }),
  getOne: (id) => api.get(`/lab-tests/${id}`),
  create: (data) => api.post('/lab-tests', data),
  update: (id, data) => api.put(`/lab-tests/${id}`, data),
  addResults: (id, data) => api.put(`/lab-tests/${id}/results`, data),
  delete: (id) => api.delete(`/lab-tests/${id}`),
  getStats: () => api.get('/lab-tests/stats/overview'),
};

// Scans
export const scanAPI = {
  getAll: (params) => api.get('/scans', { params }),
  getOne: (id) => api.get(`/scans/${id}`),
  create: (data) => api.post('/scans', data),
  update: (id, data) => api.put(`/scans/${id}`, data),
  addReport: (id, data) => api.put(`/scans/${id}/report`, data),
  delete: (id) => api.delete(`/scans/${id}`),
};

// Reports
export const reportAPI = {
  getAll: (params) => api.get('/reports', { params }),
  getOne: (id) => api.get(`/reports/${id}`),
  create: (data) => api.post('/reports', data),
  update: (id, data) => api.put(`/reports/${id}`, data),
  delete: (id) => api.delete(`/reports/${id}`),
};

// Feedback
export const feedbackAPI = {
  getAll: (params) => api.get('/feedback', { params }),
  submit: (data) => api.post('/feedback', data),
  respond: (id, data) => api.put(`/feedback/${id}/respond`, data),
  update: (id, data) => api.put(`/feedback/${id}`, data),
  getPublic: () => api.get('/feedback/public'),
};

// Dashboard
export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats'),
  getRecent: () => api.get('/dashboard/recent'),
  getReferralStats: () => api.get('/dashboard/referral-stats'),
};

// Financials
export const financialAPI = {
  getOverview: () => api.get('/financials/overview'),
  getRevenueTrend: (days) => api.get('/financials/revenue-trend', { params: { days } }),
  getByService: () => api.get('/financials/by-service'),
  getTransactions: (params) => api.get('/financials/transactions', { params }),
  getStaffPerformance: () => api.get('/financials/staff-performance'),
  getDirectorSummary: () => api.get('/financials/director-summary'),
  getStaffLeaderboard: (period) => api.get('/financials/staff-leaderboard', { params: { period } }),
  getProfitLoss: (period) => api.get('/financials/profit-loss', { params: { period } }),
  getTATAnalytics: (days) => api.get('/financials/tat-analytics', { params: { days } }),
};

// Payments
export const paymentAPI = {
  getAll: (params) => api.get('/payments', { params }),
  getOne: (id) => api.get(`/payments/${id}`),
  create: (data) => api.post('/payments', data),
  getStats: () => api.get('/payments/summary/stats'),
};

// Invoices
export const invoiceAPI = {
  getAll: (params) => api.get('/invoices', { params }),
  getOne: (id) => api.get(`/invoices/${id}`),
  create: (data) => api.post('/invoices', data),
  update: (id, data) => api.put(`/invoices/${id}`, data),
  pay: (id, data) => api.put(`/invoices/${id}/pay`, data),
  delete: (id) => api.delete(`/invoices/${id}`),
};

// Expenses
export const expenseAPI = {
  getAll: (params) => api.get('/expenses', { params }),
  getOne: (id) => api.get(`/expenses/${id}`),
  create: (data) => api.post('/expenses', data),
  update: (id, data) => api.put(`/expenses/${id}`, data),
  approve: (id) => api.put(`/expenses/${id}/approve`),
  delete: (id) => api.delete(`/expenses/${id}`),
  getStats: () => api.get('/expenses/summary/stats'),
};

// Notifications
export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};

// WebAuthn / Fingerprint
export const webauthnAPI = {
  registerOptions: () => api.post('/webauthn/register-options'),
  registerVerify: (data) => api.post('/webauthn/register-verify', data),
  loginOptions: (email) => api.post('/webauthn/login-options', { email }),
  loginVerify: (data) => api.post('/webauthn/login-verify', data),
  getCredentials: () => api.get('/webauthn/credentials'),
  deleteCredential: (id) => api.delete(`/webauthn/credentials/${id}`),
};

// Inventory
export const inventoryAPI = {
  getAll: (params) => api.get('/inventory', { params }),
  create: (data) => api.post('/inventory', data),
  update: (id, data) => api.put(`/inventory/${id}`, data),
  delete: (id) => api.delete(`/inventory/${id}`),
  addMovement: (id, data) => api.post(`/inventory/${id}/movement`, data),
  getMovements: (id, params) => api.get(`/inventory/${id}/movements`, { params }),
  getStats: () => api.get('/inventory/stats/overview'),
};

// Audit Log
export const auditLogAPI = {
  getAll: (params) => api.get('/audit-log', { params }),
  getStats: () => api.get('/audit-log/stats'),
};

// Data Export
export const exportAPI = {
  patients: () => api.post('/export/patients', {}, { responseType: 'blob' }),
  labTests: () => api.post('/export/lab-tests', {}, { responseType: 'blob' }),
  scans: () => api.post('/export/scans', {}, { responseType: 'blob' }),
  payments: () => api.post('/export/payments', {}, { responseType: 'blob' }),
  invoices: () => api.post('/export/invoices', {}, { responseType: 'blob' }),
};

// Quality Control
export const qualityControlAPI = {
  getAll: (params) => api.get('/quality-control', { params }),
  create: (data) => api.post('/quality-control', data),
  update: (id, data) => api.put(`/quality-control/${id}`, data),
  delete: (id) => api.delete(`/quality-control/${id}`),
  getStats: () => api.get('/quality-control/stats/overview'),
};

// Equipment
export const equipmentAPI = {
  getAll: (params) => api.get('/equipment', { params }),
  create: (data) => api.post('/equipment', data),
  update: (id, data) => api.put(`/equipment/${id}`, data),
  delete: (id) => api.delete(`/equipment/${id}`),
  addMaintenance: (id, data) => api.post(`/equipment/${id}/maintenance`, data),
  getMaintenance: (id) => api.get(`/equipment/${id}/maintenance`),
  getStats: () => api.get('/equipment/stats/overview'),
};

export default api;
