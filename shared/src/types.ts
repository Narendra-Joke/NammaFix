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

export interface AuthUser {
  id: number;
  username: string;
  createdAt: string;
}

export interface AuthSession extends Pick<AuthUser, "id" | "username"> {}
export interface AuthSessionResponse extends AuthSession { authenticated: true; }
export interface RegistrationResponse { registered: true; username: string; }

export interface RegisterRequest {
  username: string;
  password: string;
  confirmPassword: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}
