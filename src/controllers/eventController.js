import {
  parsePositiveIntId,
  listEvents,
  getEventById,
  createEvent,
  replaceEvent,
  updateEvent,
  deleteEvent,
} from "../services/eventService.js";

/**
 * GET /api/v1/events
 */
export async function getEvents(req, res) {
  const queryParams = req.validatedQuery || req.query;
  const { category, location, search, page, limit } = queryParams;
  const { items, meta } = await listEvents({ category, location, search, page, limit });
  res.status(200).json({ success: true, meta, data: items });
}

/**
 * GET /api/v1/events/:id
 */
export async function getEvent(req, res) {
  const id = parsePositiveIntId(req.params.id, "Event ID");
  const event = await getEventById(id);
  res.status(200).json({ success: true, data: event });
}

/**
 * POST /api/v1/events (organizer only; uses verified req.user.id)
 */
export async function postEvent(req, res) {
  const created = await createEvent(req.body, req.user.id);
  res.status(201).json({ success: true, data: created });
}

/**
 * PUT /api/v1/events/:id (organizer + owner only)
 */
export async function putEvent(req, res) {
  const id = parsePositiveIntId(req.params.id, "Event ID");
  const replaced = await replaceEvent(id, req.body, req.user.id);
  res.status(200).json({ success: true, data: replaced });
}

/**
 * PATCH /api/v1/events/:id (organizer + owner only)
 */
export async function patchEvent(req, res) {
  const id = parsePositiveIntId(req.params.id, "Event ID");
  const updated = await updateEvent(id, req.body, req.user.id);
  res.status(200).json({ success: true, data: updated });
}

/**
 * DELETE /api/v1/events/:id (organizer + owner only)
 */
export async function removeEvent(req, res) {
  const id = parsePositiveIntId(req.params.id, "Event ID");
  const deleted = await deleteEvent(id, req.user.id);
  res.status(200).json({
    success: true,
    message: `Event ${id} deleted`,
    data: deleted,
  });
}
