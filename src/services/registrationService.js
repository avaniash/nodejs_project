import {
  createOrReactivateRegistration,
  cancelUserRegistration,
  findRegistrationsByUser,
  findRegistrationsByEvent,
} from "../repositories/registrationRepository.js";
import { parsePositiveIntId, assertEventOwner } from "./eventService.js";

/**
 * Register a user for an event.
 */
export async function registerForEvent({ userId, eventId }) {
  const cleanEventId = parsePositiveIntId(eventId, "Event ID");
  const cleanUserId = parsePositiveIntId(userId, "User ID");

  return createOrReactivateRegistration({
    userId: cleanUserId,
    eventId: cleanEventId,
  });
}

/**
 * Cancel a user's registration for an event.
 */
export async function cancelRegistration({ userId, eventId }) {
  const cleanEventId = parsePositiveIntId(eventId, "Event ID");
  const cleanUserId = parsePositiveIntId(userId, "User ID");
  return cancelUserRegistration({
    userId: cleanUserId,
    eventId: cleanEventId,
  });
}

/**
 * List all registrations belonging to a user.
 */
export async function listUserRegistrations(userId) {
  const cleanUserId = parsePositiveIntId(userId, "User ID");
  return findRegistrationsByUser(cleanUserId);
}

/**
 * List attendees for an event, verifying the requester is the event's organizer.
 */
export async function listEventAttendees({ eventId, requesterId }) {
  const cleanEventId = parsePositiveIntId(eventId, "Event ID");
  const event = await assertEventOwner(cleanEventId, requesterId);
  const attendees = await findRegistrationsByEvent(cleanEventId);

  return {
    event: {
      id: event.id,
      title: event.title,
      capacity: event.capacity,
      registeredCount: event.registeredCount,
      spotsLeft: event.spotsLeft,
    },
    attendees,
  };
}
