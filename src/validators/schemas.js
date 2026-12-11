import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password cannot exceed 128 characters"),
  role: z.enum(["attendee", "organizer"]).default("attendee"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().trim().min(10, "refreshToken is required"),
});

const baseEventFields = {
  title: z.string().trim().min(2, "title must be at least 2 characters").max(200),
  description: z.string().trim().max(2000).default(""),
  category: z.string().trim().min(2, "category must be at least 2 characters").max(80),
  location: z.string().trim().min(2, "location must be at least 2 characters").max(150),
  startsAt: z
    .string()
    .refine((val) => !Number.isNaN(new Date(val).getTime()), {
      message: "startsAt must be a valid ISO date string",
    })
    .transform((val) => new Date(val).toISOString()),
  capacity: z.coerce
    .number()
    .int("capacity must be an integer")
    .positive("capacity must be a positive integer"),
  status: z.enum(["published", "cancelled"]).default("published"),
};

export const createEventSchema = z.object(baseEventFields);

export const updateEventSchema = z
  .object({
    title: baseEventFields.title,
    description: z.string().trim().max(2000),
    category: baseEventFields.category,
    location: baseEventFields.location,
    startsAt: baseEventFields.startsAt,
    capacity: baseEventFields.capacity,
    status: z.enum(["published", "cancelled"]),
  })
  .partial()
  .refine((obj) => Object.keys(obj).length > 0, {
    message: "Provide at least one valid field to update",
  });

export const eventQuerySchema = z.object({
  category: z.string().trim().optional(),
  location: z.string().trim().optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
