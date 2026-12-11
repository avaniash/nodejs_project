import { useEffect, useState, useCallback } from "react";
import {
  getStoredToken,
  getStoredRefreshToken,
  setStoredSession,
  clearStoredSession,
  onSessionChange,
  checkHealth,
  registerAccount,
  loginAccount,
  logoutAccount,
  fetchCurrentUser,
  fetchEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  registerForEvent,
  cancelEventRegistration,
  fetchMyRegistrations,
  fetchEventAttendees,
} from "./api.js";
import Navbar from "./components/Navbar.jsx";
import AuthModal from "./components/AuthModal.jsx";
import EventCard from "./components/EventCard.jsx";
import MyRegistrations from "./components/MyRegistrations.jsx";
import OrganizerStudio from "./components/OrganizerStudio.jsx";

export default function App() {
  const [token, setToken] = useState(getStoredToken);
  const [user, setUser] = useState(null);
  const [dbConnected, setDbConnected] = useState(false);

  const [activeView, setActiveView] = useState("discover");
  const [authModalMode, setAuthModalMode] = useState(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [events, setEvents] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 9, total: 0, totalPages: 1 });
  const [studioEvents, setStudioEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [page, setPage] = useState(1);

  const [registrations, setRegistrations] = useState([]);
  const [busyEventId, setBusyEventId] = useState(null);
  const [toast, setToast] = useState(null);

  function showToast(text, type = "success") {
    setToast({ text, type });
  }

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  // Verify backend & Neon DB health on mount
  useEffect(() => {
    checkHealth()
      .then((res) => setDbConnected(res.database === "connected"))
      .catch(() => setDbConnected(false));
  }, []);

  // Sync React state if apiRequest silently refreshes tokens
  useEffect(() => {
    onSessionChange((next) => {
      if (!next) {
        setToken("");
        setUser(null);
        setRegistrations([]);
        return;
      }
      setToken(next.token);
      setUser(next.user);
    });
    return () => onSessionChange(null);
  }, []);

  // Restore session from stored JWT
  useEffect(() => {
    if (!token) {
      setUser(null);
      setRegistrations([]);
      return;
    }

    fetchCurrentUser(token)
      .then((res) => setUser(res.data))
      .catch(() => {
        clearStoredSession();
        setToken("");
        setUser(null);
      });
  }, [token]);

  const loadEvents = useCallback(async () => {
    setLoadingEvents(true);
    try {
      const res = await fetchEvents({
        search: search.trim(),
        category,
        location: location.trim(),
        page,
        limit: 9,
      });
      setEvents(res.data);
      setMeta(res.meta);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoadingEvents(false);
    }
  }, [search, category, location, page]);

  const loadRegistrations = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetchMyRegistrations(token);
      setRegistrations(res.data);
    } catch {
      // Handled by session check
    }
  }, [token]);

  const loadStudioEvents = useCallback(async () => {
    if (user?.role !== "organizer") return;
    try {
      const res = await fetchEvents({ page: 1, limit: 50 });
      setStudioEvents(res.data);
    } catch (err) {
      showToast(err.message, "error");
    }
  }, [user]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    if (user) {
      void loadRegistrations();
    }
    if (user?.role === "organizer") {
      void loadStudioEvents();
    }
  }, [user, loadRegistrations, loadStudioEvents]);

  async function handleAuthSubmit(mode, payload) {
    setAuthBusy(true);
    try {
      const res =
        mode === "register"
          ? await registerAccount(payload)
          : await loginAccount(payload);

      setStoredSession({
        token: res.data.token,
        refreshToken: res.data.refreshToken,
      });
      setToken(res.data.token);
      setUser(res.data.user);
      setAuthModalMode(null);
      showToast(
        mode === "register"
          ? `Welcome to EventEase, ${res.data.user.name}!`
          : `Signed in as ${res.data.user.name}`
      );
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    const refreshToken = getStoredRefreshToken();
    if (refreshToken) {
      await logoutAccount(refreshToken).catch(() => {});
    }
    clearStoredSession();
    setToken("");
    setUser(null);
    setRegistrations([]);
    setActiveView("discover");
    showToast("Signed out.");
  }

  async function handleRegisterRsvp(eventId) {
    setBusyEventId(eventId);
    try {
      await registerForEvent(eventId, token);
      showToast("Seat confirmed! See you at the event.");
      await Promise.all([loadEvents(), loadRegistrations(), loadStudioEvents()]);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setBusyEventId(null);
    }
  }

  async function handleCancelRsvp(eventId) {
    setBusyEventId(eventId);
    try {
      await cancelEventRegistration(eventId, token);
      showToast("Registration cancelled.");
      await Promise.all([loadEvents(), loadRegistrations(), loadStudioEvents()]);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setBusyEventId(null);
    }
  }

  async function handleCreateEvent(payload) {
    await createEvent(payload, token);
    showToast("Event published!");
    await Promise.all([loadEvents(), loadStudioEvents()]);
  }

  async function handleUpdateEvent(id, payload) {
    await updateEvent(id, payload, token);
    showToast("Event updated.");
    await Promise.all([loadEvents(), loadStudioEvents(), loadRegistrations()]);
  }

  async function handleDeleteEvent(id) {
    if (!window.confirm("Delete this event permanently?")) return;
    try {
      await deleteEvent(id, token);
      showToast("Event deleted.");
      await Promise.all([loadEvents(), loadStudioEvents(), loadRegistrations()]);
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function handleLoadAttendees(eventId) {
    try {
      return await fetchEventAttendees(eventId, token);
    } catch (err) {
      showToast(err.message, "error");
      throw err;
    }
  }

  const confirmedEventIds = new Set(
    registrations
      .filter((r) => r.status === "confirmed")
      .map((r) => r.eventId)
  );

  function resetFilters() {
    setSearch("");
    setCategory("");
    setLocation("");
    setPage(1);
  }

  return (
    <div className="app-shell">
      <Navbar
        user={user}
        activeView={activeView}
        onNavigate={setActiveView}
        onOpenAuth={setAuthModalMode}
        onLogout={handleLogout}
        dbConnected={dbConnected}
      />

      {toast && (
        <div className={`toast toast-${toast.type}`} role="status">
          <span>{toast.text}</span>
          <button
            type="button"
            className="icon-close"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}

      <main className="container main-content">
        {activeView === "discover" && (
          <>
            <section className="hero-banner">
              <div>
                <h1>Discover events worth showing up for.</h1>
                <p>
                  Browse tech meetups, workshops, and live sessions backed by your
                  Node.js, Express, and Neon PostgreSQL API.
                </p>
              </div>
              {user?.role === "organizer" && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setActiveView("studio")}
                >
                  + Host an Event
                </button>
              )}
            </section>

            <section className="filter-bar" aria-label="Filter events">
              <input
                type="search"
                placeholder="Search by title or description..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />

              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All categories</option>
                <option value="tech">Tech</option>
                <option value="workshop">Workshop</option>
                <option value="music">Music</option>
              </select>

              <input
                type="text"
                placeholder="City or Online..."
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setPage(1);
                }}
              />

              {(search || category || location) && (
                <button type="button" className="btn btn-ghost" onClick={resetFilters}>
                  Clear
                </button>
              )}
            </section>

            {loadingEvents ? (
              <div className="empty-state">Loading events...</div>
            ) : events.length === 0 ? (
              <div className="empty-state">
                <h3>No matching events</h3>
                <p>Try clearing your filters or check back later.</p>
              </div>
            ) : (
              <>
                <section className="events-grid">
                  {events.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      user={user}
                      isRegistered={confirmedEventIds.has(event.id)}
                      busyId={busyEventId}
                      onRegister={handleRegisterRsvp}
                      onCancelRsvp={handleCancelRsvp}
                      onRequireAuth={() => setAuthModalMode("login")}
                    />
                  ))}
                </section>

                {meta.totalPages > 1 && (
                  <div className="pagination">
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      Previous
                    </button>
                    <span>
                      Page {meta.page} of {meta.totalPages} ({meta.total} events)
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={page >= meta.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {activeView === "tickets" && user && (
          <MyRegistrations
            registrations={registrations}
            busyId={busyEventId}
            onCancelRsvp={handleCancelRsvp}
          />
        )}

        {activeView === "studio" && user?.role === "organizer" && (
          <OrganizerStudio
            user={user}
            events={studioEvents}
            onCreateEvent={handleCreateEvent}
            onUpdateEvent={handleUpdateEvent}
            onDeleteEvent={handleDeleteEvent}
            onLoadAttendees={handleLoadAttendees}
          />
        )}
      </main>

      {authModalMode && (
        <AuthModal
          mode={authModalMode}
          onSwitchMode={setAuthModalMode}
          onClose={() => setAuthModalMode(null)}
          onSubmit={handleAuthSubmit}
          busy={authBusy}
        />
      )}
    </div>
  );
}
