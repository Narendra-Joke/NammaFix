import type { AuthErrorCode, AuthSession } from "./authClient.js";

export type AuthStatus = "checking" | "anonymous" | "authenticated";
export type AuthOperation = "checking" | "login" | "register" | "logout" | null;

export interface AuthState {
  status: AuthStatus;
  operation: AuthOperation;
  session: AuthSession | null;
  error: AuthErrorCode | "required" | null;
  notice: "registered" | null;
}

export type AuthAction =
  | { type: "check-start" }
  | { type: "check-anonymous" }
  | { type: "check-authenticated"; session: AuthSession }
  | { type: "check-failed"; error: AuthErrorCode }
  | { type: "login-start" }
  | { type: "login-succeeded"; session: AuthSession }
  | { type: "login-failed"; error: AuthErrorCode | "required" }
  | { type: "register-start" }
  | { type: "register-succeeded" }
  | { type: "register-failed"; error: AuthErrorCode | "required" }
  | { type: "logout-start" }
  | { type: "logout-succeeded" }
  | { type: "logout-failed"; error: AuthErrorCode };

export const initialAuthState: AuthState = {
  status: "checking",
  operation: "checking",
  session: null,
  error: null,
  notice: null
};

export function authFlowReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case "check-start":
      return { status: "checking", operation: "checking", session: null, error: null, notice: null };
    case "check-anonymous":
      return { status: "anonymous", operation: null, session: null, error: null, notice: null };
    case "check-authenticated":
      return { status: "authenticated", operation: null, session: action.session, error: null, notice: null };
    case "check-failed":
      return { status: "anonymous", operation: null, session: null, error: action.error, notice: null };
    case "login-start":
      return state.status === "anonymous" && state.operation === null
        ? { ...state, operation: "login", error: null, notice: null }
        : state;
    case "login-succeeded":
      return state.status === "anonymous" && state.operation === "login"
        ? { status: "authenticated", operation: null, session: action.session, error: null, notice: null }
        : state;
    case "login-failed":
      return state.status === "anonymous" && state.operation === "login"
        ? { ...state, operation: null, error: action.error }
        : state;
    case "register-start":
      return state.status === "anonymous" && state.operation === null
        ? { ...state, operation: "register", error: null, notice: null }
        : state;
    case "register-succeeded":
      return state.status === "anonymous" && state.operation === "register"
        ? { ...state, operation: null, error: null, notice: "registered" }
        : state;
    case "register-failed":
      return state.status === "anonymous" && state.operation === "register"
        ? { ...state, operation: null, error: action.error, notice: null }
        : state;
    case "logout-start":
      return state.status === "authenticated" && state.operation !== "logout"
        ? { ...state, operation: "logout", error: null }
        : state;
    case "logout-succeeded":
      return state.status === "authenticated" && state.operation === "logout"
        ? { status: "anonymous", operation: null, session: null, error: null, notice: null }
        : state;
    case "logout-failed":
      return state.status === "authenticated" && state.operation === "logout"
        ? { ...state, operation: null, error: action.error }
        : state;
  }
}
