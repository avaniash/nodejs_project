import {
  registerForEvent,
  cancelRegistration,
  listUserRegistrations,
  listEventAttendees,
} from "../services/registrationService.js";

/**
 * POST /api/v1/events/:id/register (authenticated user from JWT)
 */
export async function postRegistration(req, res) {
  const registration = await registerForEvent({
    userId: req.user.id,
    eventId: req.params.id,
  });
  res.status(201).json({ success: true, data: registration });
}

/**
 * DELETE /api/v1/events/:id/register (authenticated user from JWT)
 */
export async function removeRegistration(req, res) {
  const cancelled = await cancelRegistration({
    userId: req.user.id,
    eventId: req.params.id,
  });
  res.status(200).json({
    success: true,
    message: "Registration cancelled",
    data: cancelled,
  });
}

/**
 * GET /api/v1/registrations (authenticated user's own registrations)
 */
export async function getRegistrations(req, res) {
  const registrations = await listUserRegistrations(req.user.id);
  res.status(200).json({
    success: true,
    count: registrations.length,
    data: registrations,
  });
}

/**
 * GET /api/v1/events/:id/registrations (organizer + owner only)
 */
export async function getEventAttendees(req, res) {
  const result = await listEventAttendees({
    eventId: req.params.id,
    requesterId: req.user.id,
  });
  res.status(200).json({
    success: true,
    count: result.attendees.length,
    data: result,
  });
}
