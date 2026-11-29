import type { AuthErrorCode, AuthSession } from "./authClient.js";

export type AuthStatus = "checking" | "anonymous" | "authenticated";
export type AuthOperation = "checking" | "login" | "logout" | null;

export interface AuthState {
  status: AuthStatus;
  operation: AuthOperation;
  session: AuthSession | null;
  error: AuthErrorCode | "required" | null;
}

export type AuthAction =
  | { type: "check-start" }
  | { type: "check-anonymous" }
  | { type: "check-authenticated"; session: AuthSession }
  | { type: "check-failed"; error: AuthErrorCode }
  | { type: "login-start" }
  | { type: "login-succeeded"; session: AuthSession }
  | { type: "login-failed"; error: AuthErrorCode | "required" }
  | { type: "logout-start" }
  | { type: "logout-succeeded" }
  | { type: "logout-failed"; error: AuthErrorCode };

export const initialAuthState: AuthState = {
  status: "checking",
  operation: "checking",
  session: null,
  error: null
};

export function authFlowReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case "check-start":
      return { status: "checking", operation: "checking", session: null, error: null };
    case "check-anonymous":
      return { status: "anonymous", operation: null, session: null, error: null };
    case "check-authenticated":
      return { status: "authenticated", operation: null, session: action.session, error: null };
    case "check-failed":
      return { status: "anonymous", operation: null, session: null, error: action.error };
    case "login-start":
      return state.status === "anonymous" && state.operation !== "login"
        ? { ...state, operation: "login", error: null }
        : state;
    case "login-succeeded":
      return state.status === "anonymous" && state.operation === "login"
        ? { status: "authenticated", operation: null, session: action.session, error: null }
        : state;
    case "login-failed":
      return state.status === "anonymous" && state.operation === "login"
        ? { ...state, operation: null, error: action.error }
        : state;
    case "logout-start":
      return state.status === "authenticated" && state.operation !== "logout"
        ? { ...state, operation: "logout", error: null }
        : state;
    case "logout-succeeded":
      return state.status === "authenticated" && state.operation === "logout"
        ? { status: "anonymous", operation: null, session: null, error: null }
        : state;
    case "logout-failed":
      return state.status === "authenticated" && state.operation === "logout"
        ? { ...state, operation: null, error: action.error }
        : state;
  }
}
