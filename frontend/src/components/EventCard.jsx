function formatDate(isoString) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(isoString));
}

export default function EventCard({
  event,
  user,
  isRegistered,
  busyId,
  onRegister,
  onCancelRsvp,
  onRequireAuth,
}) {
  const isBusy = busyId === event.id;
  const isCancelled = event.status === "cancelled";
  const isSoldOut = event.spotsLeft === 0;
  const fillPercent = Math.min(
    100,
    Math.round((event.registeredCount / event.capacity) * 100)
  );

  return (
    <article className={`event-card ${isCancelled ? "event-cancelled" : ""}`}>
      <div className="card-top">
        <span className="category-badge">{event.category}</span>
        {isCancelled ? (
          <span className="status-badge badge-cancelled">Cancelled</span>
        ) : isRegistered ? (
          <span className="status-badge badge-registered">Registered ✓</span>
        ) : isSoldOut ? (
          <span className="status-badge badge-full">Sold Out</span>
        ) : (
          <span className="status-badge badge-open">{event.spotsLeft} spots left</span>
        )}
      </div>

      <h3 className="event-title">{event.title}</h3>
      <p className="event-desc">
        {event.description || "Join this upcoming EventEase community gathering."}
      </p>

      <dl className="event-meta">
        <div>
          <dt>When</dt>
          <dd>{formatDate(event.startsAt)}</dd>
        </div>
        <div>
          <dt>Where</dt>
          <dd>{event.location}</dd>
        </div>
        <div>
          <dt>Host</dt>
          <dd>{event.organizerName}</dd>
        </div>
      </dl>

      <div className="capacity-box">
        <div className="capacity-row">
          <span>Seats filled</span>
          <span>
            {event.registeredCount} / {event.capacity}
          </span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${fillPercent}%` }} />
        </div>
      </div>

      <div className="card-actions">
        {isCancelled ? (
          <button type="button" className="btn btn-muted btn-full" disabled>
            Event Cancelled
          </button>
        ) : !user ? (
          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={onRequireAuth}
          >
            Sign in to RSVP
          </button>
        ) : isRegistered ? (
          <button
            type="button"
            className="btn btn-danger-outline btn-full"
            disabled={isBusy}
            onClick={() => onCancelRsvp(event.id)}
          >
            {isBusy ? "Cancelling..." : "Cancel RSVP"}
          </button>
        ) : isSoldOut ? (
          <button type="button" className="btn btn-muted btn-full" disabled>
            Sold Out
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-full"
            disabled={isBusy}
            onClick={() => onRegister(event.id)}
          >
            {isBusy ? "Booking seat..." : "Register Now"}
          </button>
        )}
      </div>
    </article>
  );
}
