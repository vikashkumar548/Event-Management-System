const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5158/api';

const TOKEN_KEY = 'xyz_events_token';
const USER_KEY = 'xyz_events_user';

export function getStoredAuth() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    return {
      token,
      user: rawUser ? JSON.parse(rawUser) : null
    };
  } catch {
    return { token: null, user: null };
  }
}

export function setStoredAuth(token, user) {
  if (token && user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}

async function request(path, options = {}) {
  const { token } = getStoredAuth();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const message = data?.error || data?.message || data?.title || `Request failed (${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return data;
}

export const authApi = {
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  forgotPassword: (email) =>
    request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (payload) =>
    request('/auth/reset-password', { method: 'POST', body: JSON.stringify(payload) }),
  getProfile: () => request('/auth/profile'),
  updateProfile: (payload) =>
    request('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) })
};

export const eventsApi = {
  getEvents: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/events${suffix}`);
  },
  getMyEvents: () => request('/events/my'),
  getEvent: (id) => request(`/events/${id}`),
  createEvent: (payload) => request('/events', { method: 'POST', body: JSON.stringify(payload) }),
  updateEvent: (id, payload) =>
    request(`/events/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteEvent: (id) => request(`/events/${id}`, { method: 'DELETE' }),
  publishEvent: (id) => request(`/events/${id}/publish`, { method: 'POST' }),
  cancelEvent: (id) => request(`/events/${id}/cancel`, { method: 'POST' }),
  getCategories: () => request('/events/categories'),
  createCategory: (payload) =>
    request('/events/categories', { method: 'POST', body: JSON.stringify(payload) }),
  deleteCategory: (categoryId) =>
    request(`/events/categories/${categoryId}`, { method: 'DELETE' })
};

export const bookingsApi = {
  bookEvent: (eventId) =>
    request('/bookings', { method: 'POST', body: JSON.stringify({ eventId }) }),
  cancelBooking: (id) => request(`/bookings/${id}/cancel`, { method: 'POST' }),
  getMyBookings: () => request('/bookings/my'),
  getEventBookings: (eventId) => request(`/bookings/event/${eventId}`),
  getAllBookings: () => request('/bookings'),
  markAttendance: (id, checkedIn) =>
    request(`/bookings/${id}/attendance`, {
      method: 'PATCH',
      body: JSON.stringify({ checkedIn })
    }),
  promoteWaitlist: (id) => request(`/bookings/${id}/promote`, { method: 'POST' })
};

export const notificationsApi = {
  getMine: () => request('/notifications'),
  markRead: (id) => request(`/notifications/${id}/read`, { method: 'POST' }),
  sendReminders: () => request('/notifications/send-reminders', { method: 'POST' })
};

export const adminApi = {
  getUsers: (role) => request(`/admin/users${role ? `?role=${encodeURIComponent(role)}` : ''}`),
  updateUserRole: (userId, role) =>
    request(`/admin/users/${userId}/role`, { method: 'PUT', body: JSON.stringify({ role }) }),
  setUserBlocked: (userId, isBlocked) =>
    request(`/admin/users/${userId}/block`, {
      method: 'PATCH',
      body: JSON.stringify({ isBlocked })
    }),
  getAnalytics: () => request('/admin/analytics'),
  getAttendanceReports: () => request('/admin/attendance-reports'),
  getSettings: () => request('/admin/settings'),
  upsertSetting: (payload) =>
    request('/admin/settings', { method: 'PUT', body: JSON.stringify(payload) })
};
