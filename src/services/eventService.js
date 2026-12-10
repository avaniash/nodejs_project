import { AppError } from "../utils/AppError.js";
import {
  findAllEvents,
  findEventById,
  insertEvent,
  updateEventById,
  deleteEventById,
} from "../repositories/eventRepository.js";

/**
 * Parse and validate a positive integer ID or throw a 400 AppError.
 */
export function parsePositiveIntId(rawId, label = "ID") {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`${label} must be a positive integer`, 400, "INVALID_ID");
  }
  return id;
}

/**
 * Verify an event exists and belongs to the requesting organizer.
 */
export async function assertEventOwner(id, requesterId) {
  const existing = await getEventById(id);
  if (existing.organizerId !== requesterId) {
    throw new AppError(
      "Forbidden: you can only access or modify your own events",
      403,
      "FORBIDDEN"
    );
  }
  return existing;
}

/**
 * List events with optional filtering and pagination from PostgreSQL.
 */
export async function listEvents({ category, location, search, page = 1, limit = 10 } = {}) {
  const { items, total } = await findAllEvents({
    category,
    location,
    search,
    page,
    limit,
  });

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

/**
 * Get a single event by ID or throw 404.
 */
export async function getEventById(id) {
  const event = await findEventById(id);
  if (!event) {
    throw new AppError(`Event ${id} not found`, 404, "EVENT_NOT_FOUND");
  }
  return event;
}

/**
 * Create a new event in PostgreSQL.
 */
export async function createEvent(payload, organizerId) {
  return insertEvent({
    organizerId,
    ...payload,
  });
}

/**
 * Replace an existing event completely (PUT), enforcing ownership.
 */
export async function replaceEvent(id, payload, requesterId) {
  await assertEventOwner(id, requesterId);
  return updateEventById(id, payload);
}

/**
 * Partially update an existing event (PATCH), enforcing ownership.
 */
export async function updateEvent(id, payload, requesterId) {
  await assertEventOwner(id, requesterId);
  return updateEventById(id, payload);
}

/**
 * Delete an event by ID, enforcing ownership, and return the deleted record.
 */
export async function deleteEvent(id, requesterId) {
  await assertEventOwner(id, requesterId);
  return deleteEventById(id);
}
