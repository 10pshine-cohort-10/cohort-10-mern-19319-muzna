const TOKEN_KEY = 'notes.token';

export const tokenStore = {
  get: () => window.localStorage.getItem(TOKEN_KEY),
  set: (token) => window.localStorage.setItem(TOKEN_KEY, token),
  clear: () => window.localStorage.removeItem(TOKEN_KEY),
};

/** Error raised for non-2xx responses, carrying the server's message and status. */
export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

/**
 * Thin fetch wrapper: JSON in/out, bearer token, consistent errors.
 * Relative URLs are proxied to the backend by Vite in development.
 */
export async function request(path, { method = 'GET', body, headers = {} } = {}) {
  const token = tokenStore.get();
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) return null;

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const err = data && data.error ? data.error : {};
    throw new ApiError(err.message || `Request failed (${response.status})`, response.status, err.details);
  }
  return data;
}

export const authApi = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
};

export const notesApi = {
  list: ({ search, pinned } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (pinned) params.set('pinned', '1');
    const qs = params.toString();
    return request(`/notes${qs ? `?${qs}` : ''}`);
  },
  get: (id) => request(`/notes/${id}`),
  create: (payload) => request('/notes', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/notes/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => request(`/notes/${id}`, { method: 'DELETE' }),
  exportAll: () => request('/notes/export'),
  importAll: (notes) => request('/notes/import', { method: 'POST', body: { notes } }),
};
