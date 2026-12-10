const TOKEN_KEY = "eventease_token";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function apiRequest(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      payload?.error?.message || payload?.message || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.code = payload?.error?.code;
    throw err;
  }
  return payload;
}

export function checkHealth() {
  return apiRequest("/health");
}

export function registerAccount(data) {
  return apiRequest("/api/v1/auth/register", { method: "POST", body: data });
}

export function loginAccount(data) {
  return apiRequest("/api/v1/auth/login", { method: "POST", body: data });
}

export function fetchCurrentUser(token) {
  return apiRequest("/api/v1/auth/me", { token });
}

export function fetchEvents({ category, location, search, page = 1, limit = 9 } = {}) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (location) params.set("location", location);
  if (search) params.set("search", search);
  params.set("page", String(page));
  params.set("limit", String(limit));

  return apiRequest(`/api/v1/events?${params.toString()}`);
}

export function createEvent(data, token) {
  return apiRequest("/api/v1/events", { method: "POST", body: data, token });
}

export function updateEvent(id, data, token) {
  return apiRequest(`/api/v1/events/${id}`, { method: "PATCH", body: data, token });
}

export function deleteEvent(id, token) {
  return apiRequest(`/api/v1/events/${id}`, { method: "DELETE", token });
}

export function registerForEvent(eventId, token) {
  return apiRequest(`/api/v1/events/${eventId}/register`, {
    method: "POST",
    token,
  });
}

export function cancelEventRegistration(eventId, token) {
  return apiRequest(`/api/v1/events/${eventId}/register`, {
    method: "DELETE",
    token,
  });
}

export function fetchMyRegistrations(token) {
  return apiRequest("/api/v1/registrations", { token });
}

export function fetchEventAttendees(eventId, token) {
  return apiRequest(`/api/v1/events/${eventId}/registrations`, { token });
}
