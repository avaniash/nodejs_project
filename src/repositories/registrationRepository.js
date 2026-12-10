import { pool, query } from "../config/db.js";
import { AppError } from "../utils/AppError.js";

/**
 * Register a user for an event inside a transaction with row-level locking
 * so concurrent requests cannot exceed event capacity.
 */
export async function createOrReactivateRegistration({ userId, eventId }) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the event row until this transaction commits or rolls back
    const eventResult = await client.query(
      "SELECT id, title, capacity, status FROM events WHERE id = $1 FOR UPDATE",
      [eventId]
    );

    if (eventResult.rowCount === 0) {
      throw new AppError(`Event ${eventId} not found`, 404, "EVENT_NOT_FOUND");
    }

    const event = eventResult.rows[0];
    if (event.status !== "published") {
      throw new AppError(
        "Cannot register for a cancelled event",
        400,
        "EVENT_CANCELLED"
      );
    }

    const existingResult = await client.query(
      "SELECT id, status FROM registrations WHERE user_id = $1 AND event_id = $2",
      [userId, eventId]
    );
    const existing = existingResult.rows[0];

    if (existing && existing.status === "confirmed") {
      throw new AppError(
        "User is already registered for this event",
        409,
        "ALREADY_REGISTERED"
      );
    }

    const countResult = await client.query(
      "SELECT COUNT(*)::int AS confirmed_count FROM registrations WHERE event_id = $1 AND status = 'confirmed'",
      [eventId]
    );

    if (countResult.rows[0].confirmed_count >= event.capacity) {
      throw new AppError("Event is at full capacity", 409, "EVENT_FULL");
    }

    let regResult;
    if (existing) {
      regResult = await client.query(
        `
        UPDATE registrations
        SET status = 'confirmed', registered_at = NOW()
        WHERE id = $1
        RETURNING id, user_id, event_id, status, registered_at
        `,
        [existing.id]
      );
    } else {
      regResult = await client.query(
        `
        INSERT INTO registrations (user_id, event_id, status)
        VALUES ($1, $2, 'confirmed')
        RETURNING id, user_id, event_id, status, registered_at
        `,
        [userId, eventId]
      );
    }

    await client.query("COMMIT");

    const row = regResult.rows[0];
    return {
      id: row.id,
      userId: row.user_id,
      eventId: row.event_id,
      eventTitle: event.title,
      status: row.status,
      registeredAt: row.registered_at,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    if (err.code === "23503") {
      throw new AppError(`User ${userId} not found`, 404, "USER_NOT_FOUND");
    }
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Cancel an active registration for a user and event.
 */
export async function cancelUserRegistration({ userId, eventId }) {
  const result = await query(
    `
    UPDATE registrations
    SET status = 'cancelled'
    WHERE user_id = $1 AND event_id = $2 AND status = 'confirmed'
    RETURNING id, user_id, event_id, status, registered_at
    `,
    [userId, eventId]
  );

  if (result.rowCount === 0) {
    throw new AppError(
      "Active registration not found for this user and event",
      404,
      "REGISTRATION_NOT_FOUND"
    );
  }

  const row = result.rows[0];
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    status: row.status,
    registeredAt: row.registered_at,
  };
}

/**
 * List registrations for a given user joined with event summary details.
 */
export async function findRegistrationsByUser(userId) {
  const result = await query(
    `
    SELECT
      r.id,
      r.user_id,
      r.event_id,
      r.status,
      r.registered_at,
      e.title AS event_title,
      e.location AS event_location,
      e.starts_at AS event_starts_at,
      e.status AS event_status
    FROM registrations r
    JOIN events e ON e.id = r.event_id
    WHERE r.user_id = $1
    ORDER BY r.registered_at DESC
    `,
    [userId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    status: row.status,
    registeredAt: row.registered_at,
    event: {
      title: row.event_title,
      location: row.event_location,
      startsAt: row.event_starts_at,
      status: row.event_status,
    },
  }));
}

/**
 * List attendees registered for a specific event (safe public user fields only).
 */
export async function findRegistrationsByEvent(eventId) {
  const result = await query(
    `
    SELECT
      r.id,
      r.status,
      r.registered_at,
      u.id AS attendee_id,
      u.name AS attendee_name,
      u.email AS attendee_email
    FROM registrations r
    JOIN users u ON u.id = r.user_id
    WHERE r.event_id = $1
    ORDER BY r.registered_at DESC
    `,
    [eventId]
  );

  return result.rows.map((row) => ({
    registrationId: row.id,
    status: row.status,
    registeredAt: row.registered_at,
    attendee: {
      id: row.attendee_id,
      name: row.attendee_name,
      email: row.attendee_email,
    },
  }));
}
