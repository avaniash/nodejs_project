function formatDate(isoString) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(isoString));
}

export default function MyRegistrations({ registrations, busyId, onCancelRsvp }) {
  return (
    <section className="section-block">
      <div className="section-header">
        <div>
          <h1>My Tickets & RSVPs</h1>
          <p className="muted-text">
            Your confirmed and past event registrations stored in PostgreSQL.
          </p>
        </div>
      </div>

      {registrations.length === 0 ? (
        <div className="empty-state">
          <h3>No registrations yet</h3>
          <p>Head to Discover to reserve your seat at an upcoming event.</p>
        </div>
      ) : (
        <div className="ticket-list">
          {registrations.map((reg) => {
            const isConfirmed = reg.status === "confirmed";
            const isBusy = busyId === reg.eventId;

            return (
              <div key={reg.id} className="ticket-row">
                <div className="ticket-info">
                  <div className="ticket-badges">
                    <span
                      className={`status-badge ${
                        isConfirmed ? "badge-registered" : "badge-cancelled"
                      }`}
                    >
                      {reg.status}
                    </span>
                    {reg.event.status === "cancelled" && (
                      <span className="status-badge badge-cancelled">
                        event cancelled
                      </span>
                    )}
                  </div>
                  <h3>{reg.event.title}</h3>
                  <p className="muted-text">
                    {formatDate(reg.event.startsAt)} • {reg.event.location}
                  </p>
                </div>

                {isConfirmed && (
                  <button
                    type="button"
                    className="btn btn-danger-outline"
                    disabled={isBusy}
                    onClick={() => onCancelRsvp(reg.eventId)}
                  >
                    {isBusy ? "Cancelling..." : "Cancel Ticket"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
