export default function Navbar({
  user,
  activeView,
  onNavigate,
  onOpenAuth,
  onLogout,
  dbConnected,
}) {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div className="brand-group">
          <button
            type="button"
            className="brand-btn"
            onClick={() => onNavigate("discover")}
          >
            <span className="brand-mark">E</span>
            <span className="brand-name">EventEase</span>
          </button>
          <span
            className={`status-pill ${dbConnected ? "status-ok" : "status-warn"}`}
            title="Live backend & PostgreSQL health status"
          >
            <span className="status-dot" />
            {dbConnected ? "API & DB Connected" : "Checking API..."}
          </span>
        </div>

        <nav className="nav-links" aria-label="Main navigation">
          <button
            type="button"
            className={`nav-tab ${activeView === "discover" ? "active" : ""}`}
            onClick={() => onNavigate("discover")}
          >
            Discover
          </button>

          {user && (
            <button
              type="button"
              className={`nav-tab ${activeView === "tickets" ? "active" : ""}`}
              onClick={() => onNavigate("tickets")}
            >
              My Tickets
            </button>
          )}

          {user?.role === "organizer" && (
            <button
              type="button"
              className={`nav-tab ${activeView === "studio" ? "active" : ""}`}
              onClick={() => onNavigate("studio")}
            >
              Organizer Studio
            </button>
          )}
        </nav>

        <div className="auth-controls">
          {user ? (
            <>
              <div className="user-badge">
                <span className="user-name">{user.name}</span>
                <span className="role-chip">{user.role}</span>
              </div>
              <button type="button" className="btn btn-ghost" onClick={onLogout}>
                Sign Out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onOpenAuth("login")}
              >
                Log In
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onOpenAuth("register")}
              >
                Sign Up
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
