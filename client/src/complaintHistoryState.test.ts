import { describe, expect, it, vi } from "vitest";
import type { ComplaintReport } from "@nammafix/shared";
import { ComplaintApiError } from "./complaintApi.js";
import { authFlowReducer, initialAuthState } from "./authFlow.js";
import {
  complaintHistoryReducer,
  initialComplaintHistoryState,
  loadComplaintHistory
} from "./complaintHistoryState.js";

const databaseReport: ComplaintReport = {
  referenceId: "NMF-20261130-ABCDE",
  description: "Garbage is accumulating near Jayanagar.",
  category: "garbage",
  location: "Jayanagar",
  urgency: "medium",
  createdAt: "2026-11-30T08:00:00.000Z",
  status: "saved_locally"
};

describe("database complaint history loading", () => {
  it("starts in loading state and transitions to successfully loaded reports", async () => {
    expect(initialComplaintHistoryState).toEqual({ status: "loading", reports: [] });
    const result = await loadComplaintHistory(async () => [databaseReport]);
    expect(result).toEqual({ status: "loaded", reports: [databaseReport] });
    if (result.status !== "loaded") return;
    expect(complaintHistoryReducer(initialComplaintHistoryState, { type: "load-success", reports: result.reports }))
      .toEqual({ status: "loaded", reports: [databaseReport] });
  });

  it("treats an empty successful API response as loaded, not failed", async () => {
    const result = await loadComplaintHistory(async () => []);
    expect(result).toEqual({ status: "loaded", reports: [] });
    expect(complaintHistoryReducer(initialComplaintHistoryState, { type: "load-success", reports: [] }))
      .toEqual({ status: "loaded", reports: [] });
  });

  it("deduplicates overlapping loads from repeated effects", async () => {
    let resolveRequest!: (reports: ComplaintReport[]) => void;
    const loader = vi.fn(() => new Promise<ComplaintReport[]>((resolve) => { resolveRequest = resolve; }));
    const first = loadComplaintHistory(loader);
    const second = loadComplaintHistory(loader);
    expect(first).toBe(second);
    await Promise.resolve();
    expect(loader).toHaveBeenCalledOnce();
    resolveRequest([databaseReport]);
    await expect(first).resolves.toEqual({ status: "loaded", reports: [databaseReport] });
  });

  it("shows a failure state and retries the API request successfully", async () => {
    const loader = vi.fn<() => Promise<ComplaintReport[]>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce([databaseReport]);
    const failed = await loadComplaintHistory(loader);
    expect(failed).toEqual({ status: "failed" });
    const failedState = complaintHistoryReducer(initialComplaintHistoryState, { type: "load-failure" });
    expect(failedState.status).toBe("failed");

    const retried = await loadComplaintHistory(loader);
    expect(retried).toEqual({ status: "loaded", reports: [databaseReport] });
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it("identifies an expired authenticated session so App can return to login", async () => {
    const result = await loadComplaintHistory(async () => { throw new ComplaintApiError("unauthorized", 401); });
    expect(result).toEqual({ status: "unauthorized" });
    const authenticated = authFlowReducer(initialAuthState, { type: "check-authenticated", session: { id: 1, username: "evaluator" } });
    expect(authFlowReducer(authenticated, { type: "check-anonymous" }).status).toBe("anonymous");
  });
});
