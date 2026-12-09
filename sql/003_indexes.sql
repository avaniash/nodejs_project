-- Performance indexes for EventEase queries (Module 7)

CREATE INDEX IF NOT EXISTS idx_events_starts_at
  ON events (starts_at ASC, id ASC);

CREATE INDEX IF NOT EXISTS idx_events_category_lower
  ON events (LOWER(category));

CREATE INDEX IF NOT EXISTS idx_events_location_lower
  ON events (LOWER(location));

CREATE INDEX IF NOT EXISTS idx_events_organizer_id
  ON events (organizer_id);

-- Partial index speeds up counting confirmed seats per event
CREATE INDEX IF NOT EXISTS idx_registrations_event_confirmed
  ON registrations (event_id)
  WHERE status = 'confirmed';

CREATE INDEX IF NOT EXISTS idx_registrations_user_id
  ON registrations (user_id, registered_at DESC);
