import { useState } from "react";

const EMPTY_FORM = {
  title: "",
  description: "",
  category: "tech",
  location: "",
  startsAt: "",
  capacity: 50,
};

function toLocalInputValue(isoString) {
  const date = new Date(isoString);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadAttendeesCsv(eventTitle, attendees) {
  const headers = ["Name", "Email", "Status", "Registered At"];
  const rows = attendees.map((item) => [
    escapeCsvCell(item.attendee.name),
    escapeCsvCell(item.attendee.email),
    escapeCsvCell(item.status),
    escapeCsvCell(new Date(item.registeredAt).toISOString()),
  ]);
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${eventTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-attendees.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function OrganizerStudio({
  user,
  events,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onLoadAttendees,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [attendeePanel, setAttendeePanel] = useState(null);
  const [loadingAttendees, setLoadingAttendees] = useState(false);

  const myEvents = events.filter((ev) => ev.organizerId === user.id);

  function startEdit(ev) {
    setEditingId(ev.id);
    setError("");
    setForm({
      title: ev.title,
      description: ev.description || "",
      category: ev.category,
      location: ev.location,
      startsAt: toLocalInputValue(ev.startsAt),
      capacity: ev.capacity,
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
  }

  async function handleViewAttendees(ev) {
    setLoadingAttendees(true);
    try {
      const res = await onLoadAttendees(ev.id);
      setAttendeePanel(res.data);
    } finally {
      setLoadingAttendees(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const payload = {
        ...form,
        capacity: Number(form.capacity),
        startsAt: new Date(form.startsAt).toISOString(),
      };

      if (editingId) {
        await onUpdateEvent(editingId, payload);
      } else {
        await onCreateEvent(payload);
      }
      resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="studio-wrapper">
      <div className="studio-grid">
        <div className="panel-card">
          <div className="panel-header">
            <h2>{editingId ? `Edit Event #${editingId}` : "Host a New Event"}</h2>
            {editingId && (
              <button type="button" className="link-btn" onClick={resetForm}>
                Cancel edit
              </button>
            )}
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} className="stack-form">
            <label className="field">
              <span>Event Title</span>
              <input
                type="text"
                required
                minLength={2}
                placeholder="Node.js Architecture Night"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>

            <label className="field">
              <span>Description</span>
              <textarea
                rows={3}
                placeholder="What attendees will learn or experience..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </label>

            <div className="field-row">
              <label className="field">
                <span>Category</span>
                <input
                  type="text"
                  required
                  placeholder="tech, music, workshop"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </label>

              <label className="field">
                <span>Location</span>
                <input
                  type="text"
                  required
                  placeholder="Bengaluru or Online"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </label>
            </div>

            <div className="field-row">
              <label className="field">
                <span>Date & Time</span>
                <input
                  type="datetime-local"
                  required
                  value={form.startsAt}
                  onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                />
              </label>

              <label className="field">
                <span>Capacity</span>
                <input
                  type="number"
                  required
                  min={1}
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                />
              </label>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={submitting}
            >
              {submitting
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : "Publish Event"}
            </button>
          </form>
        </div>

        <div className="panel-card">
          <h2>My Hosted Events ({myEvents.length})</h2>
          <p className="muted-text">
            Manage your events, view registered attendees, and export attendee lists.
          </p>

          {myEvents.length === 0 ? (
            <div className="empty-state compact">
              <p>You haven't created any events yet. Use the form to publish one!</p>
            </div>
          ) : (
            <div className="hosted-list">
              {myEvents.map((ev) => (
                <div key={ev.id} className="hosted-item">
                  <div>
                    <div className="hosted-title-row">
                      <strong>{ev.title}</strong>
                      <span
                        className={`status-badge ${
                          ev.status === "published" ? "badge-open" : "badge-cancelled"
                        }`}
                      >
                        {ev.status}
                      </span>
                    </div>
                    <span className="muted-text">
                      {ev.location} • {ev.registeredCount}/{ev.capacity} registered
                    </span>
                  </div>

                  <div className="hosted-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={loadingAttendees}
                      onClick={() => handleViewAttendees(ev)}
                    >
                      Attendees
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => startEdit(ev)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        onUpdateEvent(ev.id, {
                          status:
                            ev.status === "published" ? "cancelled" : "published",
                        })
                      }
                    >
                      {ev.status === "published" ? "Cancel" : "Reopen"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => onDeleteEvent(ev.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {attendeePanel && (
        <div className="panel-card attendee-panel">
          <div className="panel-header">
            <div>
              <h2>Attendees — {attendeePanel.event.title}</h2>
              <p className="muted-text">
                {attendeePanel.event.registeredCount} of {attendeePanel.event.capacity}{" "}
                seats filled ({attendeePanel.event.spotsLeft} left)
              </p>
            </div>
            <div className="hosted-actions">
              {attendeePanel.attendees.length > 0 && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    downloadAttendeesCsv(
                      attendeePanel.event.title,
                      attendeePanel.attendees
                    )
                  }
                >
                  Download CSV
                </button>
              )}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setAttendeePanel(null)}
              >
                Close
              </button>
            </div>
          </div>

          {attendeePanel.attendees.length === 0 ? (
            <div className="empty-state compact">
              <p>No attendees have registered for this event yet.</p>
            </div>
          ) : (
            <div className="attendee-table-wrap">
              <table className="attendee-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Registered At</th>
                  </tr>
                </thead>
                <tbody>
                  {attendeePanel.attendees.map((row) => (
                    <tr key={row.registrationId}>
                      <td>{row.attendee.name}</td>
                      <td>{row.attendee.email}</td>
                      <td>
                        <span
                          className={`status-badge ${
                            row.status === "confirmed"
                              ? "badge-registered"
                              : "badge-cancelled"
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td>{new Date(row.registeredAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
