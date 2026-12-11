const TOKEN_KEY = "eventease_token";
const REFRESH_TOKEN_KEY = "eventease_refresh_token";

let refreshPromise = null;
let sessionChangeListener = null;

export function onSessionChange(listener) {
  sessionChangeListener = listener;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function getStoredRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY) || "";
}

export function setStoredSession({ token, refreshToken }) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }

  if (refreshToken !== undefined) {
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    } else {
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  }
}

export function clearStoredSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

async function rawFetch(path, { method = "GET", body, token } = {}) {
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
  return { res, payload };
}

async function tryRefreshTokens() {
  const storedRefresh = getStoredRefreshToken();
  if (!storedRefresh) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      const { res, payload } = await rawFetch("/api/v1/auth/refresh", {
        method: "POST",
        body: { refreshToken: storedRefresh },
      });

      if (!res.ok) {
        clearStoredSession();
        if (sessionChangeListener) sessionChangeListener(null);
        return null;
      }

      const nextSession = {
        token: payload.data.token,
        refreshToken: payload.data.refreshToken,
        user: payload.data.user,
      };
      setStoredSession(nextSession);
      if (sessionChangeListener) sessionChangeListener(nextSession);
      return nextSession.token;
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

async function apiRequest(path, { method = "GET", body, token, retryOn401 = true } = {}) {
  const activeToken = token ?? getStoredToken();
  const { res, payload } = await rawFetch(path, { method, body, token: activeToken });

  if (
    res.status === 401 &&
    retryOn401 &&
    activeToken &&
    !path.startsWith("/api/v1/auth/login") &&
    !path.startsWith("/api/v1/auth/register") &&
    !path.startsWith("/api/v1/auth/refresh")
  ) {
    const newToken = await tryRefreshTokens();
    if (newToken) {
      return apiRequest(path, { method, body, token: newToken, retryOn401: false });
    }
  }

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
  return apiRequest("/health", { retryOn401: false });
}

export function registerAccount(data) {
  return apiRequest("/api/v1/auth/register", { method: "POST", body: data });
}

export function loginAccount(data) {
  return apiRequest("/api/v1/auth/login", { method: "POST", body: data });
}

export function logoutAccount(refreshToken) {
  return apiRequest("/api/v1/auth/logout", {
    method: "POST",
    body: { refreshToken },
    retryOn401: false,
  });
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
