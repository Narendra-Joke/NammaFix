import { z } from "zod";

export const languageSchema = z.enum(["en", "hi", "kn", "mr"]);
export const categorySchema = z.enum(["pothole", "garbage", "streetlight", "water", "drainage", "road_damage", "other"]);
export const urgencySchema = z.enum(["low", "medium", "high"]);
export const complaintDraftSchema = z.object({
  description: z.string().trim().min(4, "Add a little more detail to the complaint."),
  category: categorySchema,
  location: z.string().trim().min(2, "Enter a location; it will not be guessed."),
  urgency: urgencySchema
});
export const healthResponseSchema = z.object({ status: z.literal("ok") });
