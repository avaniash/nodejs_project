import { Router } from "express";
import { authenticate, authorize } from "../middlewares/authMiddleware.js";
import { validateBody, validateQuery } from "../middlewares/validateRequest.js";
import {
  createEventSchema,
  updateEventSchema,
  eventQuerySchema,
} from "../validators/schemas.js";
import {
  getEvents,
  getEvent,
  postEvent,
  putEvent,
  patchEvent,
  removeEvent,
} from "../controllers/eventController.js";
import {
  postRegistration,
  removeRegistration,
  getEventAttendees,
} from "../controllers/registrationController.js";

const router = Router();

// Public event discovery routes
router.get("/", validateQuery(eventQuerySchema), getEvents);
router.get("/:id", getEvent);

// Organizer-only event management routes
router.post(
  "/",
  authenticate,
  authorize("organizer"),
  validateBody(createEventSchema),
  postEvent
);
router.put(
  "/:id",
  authenticate,
  authorize("organizer"),
  validateBody(createEventSchema),
  putEvent
);
router.patch(
  "/:id",
  authenticate,
  authorize("organizer"),
  validateBody(updateEventSchema),
  patchEvent
);
router.delete("/:id", authenticate, authorize("organizer"), removeEvent);

// Organizer attendee list (owner only)
router.get(
  "/:id/registrations",
  authenticate,
  authorize("organizer"),
  getEventAttendees
);

// Authenticated RSVP routes (attendee or organizer)
router.post("/:id/register", authenticate, postRegistration);
router.delete("/:id/register", authenticate, removeRegistration);

export default router;
