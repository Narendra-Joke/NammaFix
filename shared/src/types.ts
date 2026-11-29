export type Language = "en" | "hi" | "kn" | "mr";
export type Category = "pothole" | "garbage" | "streetlight" | "water" | "drainage" | "road_damage" | "other";
export type Urgency = "low" | "medium" | "high";

export interface ComplaintDraft {
  description: string;
  category: Category;
  location: string;
  urgency: Urgency;
}

export interface ComplaintReport extends ComplaintDraft {
  referenceId: string;
  createdAt: string;
  status: "saved_locally";
}

export interface ExtractedComplaint {
  category: Category | null;
  location: string;
  urgency: Urgency;
  description: string;
}

export type MissingComplaintField = "category" | "location";

export interface HealthResponse {
  status: "ok";
}
