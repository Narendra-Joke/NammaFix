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
