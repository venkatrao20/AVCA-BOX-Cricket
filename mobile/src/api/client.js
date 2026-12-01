import { API_URL } from '../config';

let authToken = null;
let onUnauthorized = null;

export const setAuthToken = (token) => {
  authToken = token;
};

/** Called when the server says the JWT is invalid/expired (AuthContext logs the user out). */
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

export class ApiError extends Error {
  constructor(message, status, fieldErrors = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors; // { email: 'This email is already registered', ... }
  }
}

const request = async (method, path, body) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    throw new ApiError(
      err.name === 'AbortError'
        ? 'The server took too long to respond. Please try again.'
        : `Cannot reach the server at ${API_URL}. Check that the backend is running and your phone is on the same Wi-Fi.`,
      0
    );
  } finally {
    clearTimeout(timeout);
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    // non-JSON response
  }

  if (!response.ok) {
    const fieldErrors = {};
    (data.errors || []).forEach((e) => {
      if (e.field && !fieldErrors[e.field]) fieldErrors[e.field] = e.message;
    });
    if (response.status === 401 && authToken && onUnauthorized) onUnauthorized();
    throw new ApiError(data.message || `Request failed (${response.status})`, response.status, fieldErrors);
  }
  return data;
};

export const api = {
  // auth
  register: (payload) => request('POST', '/auth/register', payload),
  login: (payload) => request('POST', '/auth/login', payload),
  me: () => request('GET', '/auth/me'),
  updateProfile: (payload) => request('PUT', '/auth/profile', payload),
  changePassword: (payload) => request('PUT', '/auth/password', payload),
  requestPasswordReset: (email) => request('POST', '/auth/password/forgot', { email }),
  resetPassword: (payload) => request('POST', '/auth/password/reset', payload),
  // venue & bookings
  venue: () => request('GET', '/venue'),
  availability: (date, duration) => request('GET', `/bookings/availability?date=${date}&duration=${duration}`),
  quote: (payload) => request('POST', '/bookings/quote', payload),
  createBooking: (payload) => request('POST', '/bookings', payload),
  myBookings: () => request('GET', '/bookings/me'),
  cancelBooking: (id) => request('PATCH', `/bookings/${id}/cancel`),
  media: () => request('GET', '/media'),
  adminBookings: () => request('GET', '/admin/bookings'),
  updatePaymentStatus: (id, paymentStatus) => request('PATCH', `/admin/bookings/${id}/payment`, { paymentStatus }),
  adminMedia: () => request('GET', '/admin/media'),
  createMedia: (payload) => request('POST', '/admin/media', payload),
  setMediaPublished: (id, isPublished) => request('PATCH', `/admin/media/${id}`, { isPublished }),
  updateAvatar: (url) => request('PUT', '/media/profile', { url }),
  uploadAsset: async (uri, purpose, resourceType, mimeType) => {
    const { upload } = await request('POST', '/media/signature', { purpose, resourceType });
    const form = new FormData();
    const type = mimeType || (resourceType === 'video' ? 'video/mp4' : 'image/jpeg');
    const extension = type.split('/')[1]?.split(';')[0] || (resourceType === 'video' ? 'mp4' : 'jpg');
    form.append('file', {
      uri,
      name: `avca-upload.${extension}`,
      type,
    });
    form.append('api_key', upload.apiKey);
    Object.entries(upload).forEach(([key, value]) => {
      if (!['apiKey', 'cloudName', 'resourceType'].includes(key)) form.append(key, String(value));
    });
    const response = await fetch(`https://api.cloudinary.com/v1_1/${upload.cloudName}/${upload.resourceType}/upload`, {
      method: 'POST',
      body: form,
    });
    let data;
    try {
      data = await response.json();
    } catch {
      throw new ApiError('The media storage service returned an invalid response.', response.status);
    }
    if (!response.ok || !data.secure_url) {
      throw new ApiError(data.error?.message || 'Could not upload this file. Please try again.', response.status);
    }
    return { url: data.secure_url, resourceType: upload.resourceType };
  },
};
