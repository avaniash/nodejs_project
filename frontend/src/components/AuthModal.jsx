import { useState } from "react";

export default function AuthModal({ mode, onSwitchMode, onClose, onSubmit, busy }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("attendee");
  const [error, setError] = useState("");

  const isRegister = mode === "register";

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const payload = isRegister
        ? { name, email, password, role }
        : { email, password };
      await onSubmit(mode, payload);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <h2>{isRegister ? "Create EventEase Account" : "Welcome Back"}</h2>
          <button
            type="button"
            className="icon-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        <p className="modal-subtitle">
          {isRegister
            ? "Sign up as an attendee to RSVP or as an organizer to host events."
            : "Log in with your email and password to manage tickets or events."}
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="stack-form">
          {isRegister && (
            <label className="field">
              <span>Full Name</span>
              <input
                type="text"
                required
                minLength={2}
                placeholder="Avni Ashar"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}

          <label className="field">
            <span>Email Address</span>
            <input
              type="email"
              required
              placeholder="you@eventease.dev"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              required
              minLength={isRegister ? 8 : 1}
              placeholder={isRegister ? "Minimum 8 characters" : "Your password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {isRegister && (
            <label className="field">
              <span>Account Role</span>
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="attendee">Attendee (Discover & RSVP)</option>
                <option value="organizer">Organizer (Host & Manage Events)</option>
              </select>
            </label>
          )}

          <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
            {busy
              ? "Please wait..."
              : isRegister
                ? "Create Account"
                : "Log In"}
          </button>
        </form>

        <div className="modal-footer">
          {isRegister ? (
            <span>
              Already have an account?{" "}
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setError("");
                  onSwitchMode("login");
                }}
              >
                Log in
              </button>
            </span>
          ) : (
            <span>
              New to EventEase?{" "}
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setError("");
                  onSwitchMode("register");
                }}
              >
                Create an account
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
