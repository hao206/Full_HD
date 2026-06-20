import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '';

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── Request interceptor: attach JWT ────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('cf_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response interceptor: handle auth errors ───────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;

    if (status === 401) {
      // Token hết hạn hoặc không hợp lệ → xoá và redirect
      localStorage.removeItem('cf_token');
      localStorage.removeItem('cf_user');
      if (!window.location.pathname.startsWith('/auth')) {
        window.location.href = '/auth/login';
      }
    }

    return Promise.reject(error);
  }
);

// ─── API helpers ─────────────────────────────────────────

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

// Projects
export const projectAPI = {
  list: () => api.get('/projects'),
  create: (data) => api.post('/projects', data),
  get: (id) => api.get(`/projects/${id}`),
  update: (id, data) => api.put(`/projects/${id}`, data),
  delete: (id) => api.delete(`/projects/${id}`),
  join: (projectCode) => api.post('/projects/join', { projectCode }),
  pending: (id) => api.get(`/projects/${id}/pending`),
  approve: (id, userId) => api.post(`/projects/${id}/approve/${userId}`),
  reject: (id, userId) => api.post(`/projects/${id}/reject/${userId}`),
  regenerateCode: (id) => api.post(`/projects/${id}/regenerate-code`),
};

// Members
export const memberAPI = {
  list: (projectId) => api.get(`/projects/${projectId}/members`),
  updateRole: (projectId, userId, data) => api.put(`/projects/${projectId}/members/${userId}/role`, data),
  remove: (projectId, userId) => api.delete(`/projects/${projectId}/members/${userId}`),
  score: (projectId, userId, data) => api.post(`/projects/${projectId}/members/${userId}/score`, data),
  getCustomRoles: (projectId) => api.get(`/projects/${projectId}/custom-roles`),
  createCustomRole: (projectId, data) => api.post(`/projects/${projectId}/custom-roles`, data),
  updateCustomRole: (projectId, roleId, data) => api.put(`/projects/${projectId}/custom-roles/${roleId}`, data),
  deleteCustomRole: (projectId, roleId) => api.delete(`/projects/${projectId}/custom-roles/${roleId}`),
};

// Phases
export const phaseAPI = {
  list: (projectId) => api.get(`/projects/${projectId}/phases`),
  create: (projectId, data) => api.post(`/projects/${projectId}/phases`, data),
  update: (projectId, phaseId, data) => api.put(`/projects/${projectId}/phases/${phaseId}`, data),
  delete: (projectId, phaseId) => api.delete(`/projects/${projectId}/phases/${phaseId}`),
  reorder: (projectId, phases) => api.patch(`/projects/${projectId}/phases/reorder`, { phases }),
};

// Notifications
export const notificationAPI = {
  list: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
};

// Chat
export const chatAPI = {
  getSettings: (projectId) => api.get(`/projects/${projectId}/chat-settings`),
  updateSettings: (projectId, data) => api.put(`/projects/${projectId}/chat-settings`, data),
  clearChat: (projectId) => api.delete(`/projects/${projectId}/chat`),
};

// Admin
export const adminAPI = {
  stats: () => api.get('/admin/stats'),
  users: (params) => api.get('/admin/users', { params }),
  toggleLock: (id) => api.put(`/admin/users/${id}/lock`),
  updateRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  projects: (params) => api.get('/admin/projects', { params }),
  deleteProject: (id) => api.delete(`/admin/projects/${id}`),
  broadcast: (data) => api.post('/admin/broadcast', data),
};

export default api;
