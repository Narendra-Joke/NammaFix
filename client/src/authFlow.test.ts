import { describe, expect, it } from "vitest";
import {
  authFlowReducer,
  initialAuthState
} from "./authFlow.js";

const session = { id: 1, username: "evaluator" };

describe("evaluator authentication state", () => {
  it("starts in a session-check state so the complaint app is gated", () => {
    expect(initialAuthState).toMatchObject({ status: "checking", operation: "checking", session: null });
  });

  it("restores an authenticated session and supports login transitions", () => {
    const restored = authFlowReducer(initialAuthState, { type: "check-authenticated", session });
    expect(restored).toMatchObject({ status: "authenticated", session, operation: null });

    const anonymous = authFlowReducer(initialAuthState, { type: "check-anonymous" });
    const submitting = authFlowReducer(anonymous, { type: "login-start" });
    expect(submitting.operation).toBe("login");
    expect(authFlowReducer(submitting, { type: "login-succeeded", session })).toMatchObject({ status: "authenticated", session });
  });

  it("keeps invalid-credential and network failures on the login state", () => {
    const anonymous = authFlowReducer(initialAuthState, { type: "check-anonymous" });
    const submitting = authFlowReducer(anonymous, { type: "login-start" });
    const invalid = authFlowReducer(submitting, { type: "login-failed", error: "credentials" });
    expect(invalid).toMatchObject({ status: "anonymous", operation: null, error: "credentials" });
    expect(authFlowReducer(initialAuthState, { type: "check-failed", error: "network" })).toMatchObject({ status: "anonymous", error: "network" });
  });

  it("records successful registration without authenticating until the user signs in", () => {
    const anonymous = authFlowReducer(initialAuthState, { type: "check-anonymous" });
    const registering = authFlowReducer(anonymous, { type: "register-start" });
    const registered = authFlowReducer(registering, { type: "register-succeeded" });
    expect(registered).toMatchObject({ status: "anonymous", operation: null, notice: "registered" });
  });

  it("returns to login only after logout succeeds and stays authenticated on logout failure", () => {
    const authenticated = authFlowReducer(initialAuthState, { type: "check-authenticated", session });
    const signingOut = authFlowReducer(authenticated, { type: "logout-start" });
    expect(signingOut).toMatchObject({ status: "authenticated", operation: "logout" });
    expect(authFlowReducer(signingOut, { type: "logout-failed", error: "network" })).toMatchObject({ status: "authenticated", error: "network" });
    expect(authFlowReducer(signingOut, { type: "logout-succeeded" })).toMatchObject({ status: "anonymous", session: null });
  });
});
