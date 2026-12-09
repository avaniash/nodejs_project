import {
  createOrReactivateRegistration,
  cancelUserRegistration,
  findRegistrationsByUser,
} from "../repositories/registrationRepository.js";
import { parsePositiveIntId } from "./eventService.js";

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
