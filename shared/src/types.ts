export type Language = "en" | "hi" | "kn";
export type Category = "pothole" | "garbage" | "streetlight" | "water" | "drainage" | "road_damage" | "other";
export type Urgency = "low" | "normal" | "high";

export interface HealthResponse {
  status: "ok";
}
