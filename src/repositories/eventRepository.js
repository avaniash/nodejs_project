import { query } from "../config/db.js";

function mapEventRow(row) {
  if (!row) return null;
  const registeredCount = Number(row.registered_count || 0);
  return {
    id: row.id,
    organizerId: row.organizer_id,
    organizerName: row.organizer_name,
    title: row.title,
    description: row.description,
    category: row.category,
    location: row.location,
    startsAt: row.starts_at,
    capacity: row.capacity,
    registeredCount,
    spotsLeft: Math.max(0, row.capacity - registeredCount),
    status: row.status,
    createdAt: row.created_at,
  };
}

function buildWhereClause({ category, location, search }) {
  const conditions = [];
  const params = [];

  if (category) {
    params.push(category);
    conditions.push(`LOWER(e.category) = LOWER($${params.length})`);
  }
  if (location) {
    params.push(location);
    conditions.push(`LOWER(e.location) = LOWER($${params.length})`);
  }
  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(e.title ILIKE $${params.length} OR e.description ILIKE $${params.length})`
    );
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  return { whereSql, params };
}

const EVENT_SELECT_SQL = `
  SELECT
    e.id,
    e.organizer_id,
    u.name AS organizer_name,
    e.title,
    e.description,
    e.category,
    e.location,
    e.starts_at,
    e.capacity,
    e.status,
    e.created_at,
    COUNT(r.id) FILTER (WHERE r.status = 'confirmed')::int AS registered_count
  FROM events e
  JOIN users u ON u.id = e.organizer_id
  LEFT JOIN registrations r ON r.event_id = e.id
`;

/**
 * List events from PostgreSQL with filtering, pagination, and registration counts.
 */
export async function findAllEvents({ category, location, search, page, limit }) {
  const { whereSql, params } = buildWhereClause({ category, location, search });

  const countResult = await query(
    `SELECT COUNT(*)::int AS total FROM events e ${whereSql}`,
    params
  );
  const total = countResult.rows[0].total;

  const offset = (page - 1) * limit;
  const dataParams = [...params, limit, offset];

  const dataResult = await query(
    `
    ${EVENT_SELECT_SQL}
    ${whereSql}
    GROUP BY e.id, u.name
    ORDER BY e.starts_at ASC, e.id ASC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `,
    dataParams
  );

  return {
    items: dataResult.rows.map(mapEventRow),
    total,
  };
}

/**
 * Find one event by ID with organizer name and confirmed registration count.
 */
export async function findEventById(id) {
  const result = await query(
    `
    ${EVENT_SELECT_SQL}
    WHERE e.id = $1
    GROUP BY e.id, u.name
    `,
    [id]
  );
  return mapEventRow(result.rows[0]);
}

/**
 * Insert a new event row and return the created event with joined metadata.
 */
export async function insertEvent({
  organizerId,
  title,
  description,
  category,
  location,
  startsAt,
  capacity,
}) {
  const result = await query(
    `
    INSERT INTO events (organizer_id, title, description, category, location, starts_at, capacity)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING id
    `,
    [organizerId, title, description, category, location, startsAt, capacity]
  );
  return findEventById(result.rows[0].id);
}

const COLUMN_MAP = {
  title: "title",
  description: "description",
  category: "category",
  location: "location",
  startsAt: "starts_at",
  capacity: "capacity",
  status: "status",
};

/**
 * Update selected columns on an event row dynamically using parameterized placeholders.
 */
export async function updateEventById(id, fields) {
  const setClauses = [];
  const params = [];

  for (const [key, value] of Object.entries(fields)) {
    const column = COLUMN_MAP[key];
    if (column && value !== undefined) {
      params.push(value);
      setClauses.push(`${column} = $${params.length}`);
    }
  }

  params.push(id);
  const result = await query(
    `
    UPDATE events
    SET ${setClauses.join(", ")}
    WHERE id = $${params.length}
    RETURNING id
    `,
    params
  );

  if (result.rowCount === 0) return null;
  return findEventById(id);
}

/**
 * Delete an event by ID and return the deleted snapshot.
 */
export async function deleteEventById(id) {
  const existing = await findEventById(id);
  if (!existing) return null;

  await query("DELETE FROM events WHERE id = $1", [id]);
  return existing;
}
