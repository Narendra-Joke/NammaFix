import { z } from "zod";

export const languageSchema = z.enum(["en", "hi", "kn"]);
export const categorySchema = z.enum(["pothole", "garbage", "streetlight", "water", "drainage", "road_damage", "other"]);
export const urgencySchema = z.enum(["low", "normal", "high"]);
export const healthResponseSchema = z.object({ status: z.literal("ok") });
