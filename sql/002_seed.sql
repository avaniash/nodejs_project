-- Initial sample data for EventEase (Module 5)

INSERT INTO users (id, name, email, password_hash, role)
VALUES
  (1, 'Demo Organizer', 'organizer@eventease.dev', 'placeholder-hash-module-5', 'organizer'),
  (2, 'Demo Attendee', 'attendee@eventease.dev', 'placeholder-hash-module-5', 'attendee')
ON CONFLICT (email) DO NOTHING;

INSERT INTO events (id, organizer_id, title, description, category, location, starts_at, capacity, status)
VALUES
  (1, 1, 'Node.js Beginners Meetup', 'Introductory meetup for Node.js developers', 'tech', 'Bengaluru', '2027-01-15T18:00:00Z', 50, 'published'),
  (2, 1, 'Indie Acoustic Night', 'Live acoustic music evening', 'music', 'Mumbai', '2027-01-20T19:30:00Z', 120, 'published'),
  (3, 1, 'PostgreSQL Data Modeling Workshop', 'Hands-on relational schema design', 'workshop', 'Online', '2027-02-02T15:00:00Z', 80, 'published')
ON CONFLICT (id) DO NOTHING;

-- Keep auto-increment sequences synced with manually inserted IDs
SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1));
SELECT setval(pg_get_serial_sequence('events', 'id'), COALESCE((SELECT MAX(id) FROM events), 1));
SELECT setval(pg_get_serial_sequence('registrations', 'id'), COALESCE((SELECT MAX(id) FROM registrations), 1));
