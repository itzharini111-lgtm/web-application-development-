const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'campuspool_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const error = new Error(data?.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  // Meta
  getLocations: () => apiRequest('/api/locations'),
  getStats: () => apiRequest('/api/stats'),

  // Auth
  register: (payload) =>
    apiRequest('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (userId) =>
    apiRequest('/api/auth/login', { method: 'POST', body: JSON.stringify({ userId }) }),
  getMe: () => apiRequest('/api/auth/me'),
  updateMe: (payload) =>
    apiRequest('/api/auth/me', { method: 'PATCH', body: JSON.stringify(payload) }),

  // Rides
  getRides: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') qs.set(key, String(val));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/api/rides${suffix}`);
  },
  getMatches: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') qs.set(key, String(val));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/api/rides/match${suffix}`);
  },
  getMyRides: () => apiRequest('/api/rides/mine'),
  createRide: (payload) =>
    apiRequest('/api/rides', { method: 'POST', body: JSON.stringify(payload) }),
  updateRide: (rideId, payload) =>
    apiRequest(`/api/rides/${encodeURIComponent(rideId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  cancelRide: (rideId) =>
    apiRequest(`/api/rides/${encodeURIComponent(rideId)}/cancel`, { method: 'POST' }),

  // Bookings
  createBooking: (payload) =>
    apiRequest('/api/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  respondBooking: (bookingId, decision) =>
    apiRequest(`/api/bookings/${encodeURIComponent(bookingId)}/respond`, {
      method: 'PATCH',
      body: JSON.stringify({ decision }),
    }),
  cancelBooking: (bookingId) =>
    apiRequest(`/api/bookings/${encodeURIComponent(bookingId)}/cancel`, { method: 'POST' }),
  getHistory: () => apiRequest('/api/bookings/history'),
};
