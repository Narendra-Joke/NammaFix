import { z } from "zod";

export const languageSchema = z.enum(["en", "hi", "kn", "mr"]);
export const categorySchema = z.enum(["pothole", "garbage", "streetlight", "water", "drainage", "road_damage", "other"]);
export const urgencySchema = z.enum(["low", "medium", "high"]);
export const complaintDraftSchema = z.object({
  description: z.string().refine((value) => value.trim().length >= 4, "Add a little more detail to the complaint."),
  category: categorySchema,
  location: z.string().refine((value) => value.trim().length >= 2, "Enter a location; it will not be guessed."),
  urgency: urgencySchema
});
export const complaintReportSchema = complaintDraftSchema.extend({
  referenceId: z.string().regex(/^NMF-\d{8}-[A-Z0-9]{5}$/),
  createdAt: z.string().datetime(),
  status: z.literal("saved_locally")
});
export const healthResponseSchema = z.object({ status: z.literal("ok") });
export const legacyOwnerUsername = "legacy_owner";
export const usernameSchema = z.string().trim().toLowerCase()
  .regex(/^[a-z0-9_]{3,30}$/)
  .refine((username) => username !== legacyOwnerUsername, "This username is reserved.");
export const registerRequestSchema = z.object({
  username: usernameSchema,
  password: z.string().min(4).max(72),
  confirmPassword: z.string().min(1).max(72)
}).strict().refine((value) => value.password === value.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match." });
export const loginRequestSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1).max(1024)
}).strict();
export const authSessionSchema = z.object({ authenticated: z.literal(true), id: z.number().int().positive(), username: usernameSchema });
export const registrationResponseSchema = z.object({ registered: z.literal(true), username: usernameSchema });
