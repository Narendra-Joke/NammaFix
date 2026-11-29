import { describe, expect, it } from "vitest";
import type { ComplaintReport } from "@nammafix/shared";
import { complaintFlowReducer, initialComplaintFlow, type ComplaintFlowState } from "./complaintFlow.js";
import {
  clearComplaintDraftSession,
  COMPLAINT_DRAFT_SESSION_KEY,
  completeAndClearComplaintDraft,
  initializeComplaintFlow,
  restoreComplaintDraftSession,
  saveComplaintDraftSession,
  type SessionStorageLike
} from "./complaintDraftSession.js";
import { draftCopy } from "./draftCopy.js";

class MemorySessionStorage implements SessionStorageLike {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}

const report: ComplaintReport = {
  referenceId: "NMF-20261130-ABCDE",
  description: "There is garbage near Jayanagar.",
  category: "garbage",
  location: "Jayanagar",
  urgency: "medium",
  createdAt: "2026-11-30T08:00:00.000Z",
  status: "saved_locally"
};

const reviewFlow: ComplaintFlowState = {
  language: "kn",
  stage: "review",
  analyzed: true,
  draft: { description: report.description, category: report.category, location: report.location, urgency: "high" },
  report
};

describe("temporary complaint session draft", () => {
  it("restores an in-progress entry and its description after refresh", () => {
    const storage = new MemorySessionStorage();
    const flow = { ...initialComplaintFlow, language: "mr" as const, draft: { ...initialComplaintFlow.draft, description: "Broken streetlight near Shivaji Nagar" } };
    expect(saveComplaintDraftSession(flow, storage)).toBe(true);
    expect(restoreComplaintDraftSession(storage)).toEqual(flow);
    expect(initializeComplaintFlow("en", storage)).toEqual(flow);
  });

  it("restores the review step, every field, language and edit identity", () => {
    const storage = new MemorySessionStorage();
    expect(saveComplaintDraftSession(reviewFlow, storage)).toBe(true);
    const restored = restoreComplaintDraftSession(storage);
    expect(restored).toEqual(reviewFlow);
    expect(restored?.stage).toBe("review");
    expect(restored?.report?.referenceId).toBe(report.referenceId);
    expect(restored?.report?.createdAt).toBe(report.createdAt);
  });

  it("keeps the restored report and values when going Back to Edit", () => {
    const storage = new MemorySessionStorage();
    saveComplaintDraftSession(reviewFlow, storage);
    const restored = restoreComplaintDraftSession(storage);
    expect(restored).not.toBeNull();
    const edited = complaintFlowReducer(restored!, { type: "back-to-edit" });
    expect(edited.stage).toBe("details");
    expect(edited.draft).toEqual(reviewFlow.draft);
    expect(edited.report).toEqual(report);
  });

  it("starts from a clean initial state when storage is empty", () => {
    expect(restoreComplaintDraftSession(new MemorySessionStorage())).toBeNull();
  });

  it("clears corrupted or invalid review data without throwing", () => {
    const storage = new MemorySessionStorage();
    storage.setItem(COMPLAINT_DRAFT_SESSION_KEY, "{not-json");
    expect(restoreComplaintDraftSession(storage)).toBeNull();
    expect(storage.getItem(COMPLAINT_DRAFT_SESSION_KEY)).toBeNull();
    storage.setItem(COMPLAINT_DRAFT_SESSION_KEY, "{not-json");
    expect(initializeComplaintFlow("mr", storage)).toEqual({ ...initialComplaintFlow, language: "mr" });
    storage.setItem(COMPLAINT_DRAFT_SESSION_KEY, JSON.stringify({ version: 1, ...reviewFlow, draft: { ...reviewFlow.draft, location: "" } }));
    expect(restoreComplaintDraftSession(storage)).toBeNull();
    expect(storage.getItem(COMPLAINT_DRAFT_SESSION_KEY)).toBeNull();
  });

  it("clears the draft only after the confirmed save succeeds", async () => {
    const storage = new MemorySessionStorage();
    saveComplaintDraftSession(reviewFlow, storage);
    await expect(completeAndClearComplaintDraft(async () => report, storage)).resolves.toEqual(report);
    expect(storage.getItem(COMPLAINT_DRAFT_SESSION_KEY)).toBeNull();

    saveComplaintDraftSession(reviewFlow, storage);
    await expect(completeAndClearComplaintDraft(async () => { throw new Error("save failed"); }, storage)).rejects.toThrow("save failed");
    expect(restoreComplaintDraftSession(storage)).toEqual(reviewFlow);
  });

  it("clears the temporary draft when the user explicitly cancels it", () => {
    const storage = new MemorySessionStorage();
    saveComplaintDraftSession(reviewFlow, storage);
    clearComplaintDraftSession(storage);
    expect(storage.getItem(COMPLAINT_DRAFT_SESSION_KEY)).toBeNull();
  });

  it("keeps all four discard labels translated", () => {
    expect(Object.keys(draftCopy).sort()).toEqual(["en", "hi", "kn", "mr"]);
    expect(Object.values(draftCopy).every(({ discard }) => discard.trim().length > 0)).toBe(true);
  });

  it("does not throw when sessionStorage access fails", () => {
    const unavailable: SessionStorageLike = {
      getItem() { throw new Error("blocked"); },
      setItem() { throw new Error("blocked"); },
      removeItem() { throw new Error("blocked"); }
    };
    expect(restoreComplaintDraftSession(unavailable)).toBeNull();
    expect(saveComplaintDraftSession(reviewFlow, unavailable)).toBe(false);
    expect(() => clearComplaintDraftSession(unavailable)).not.toThrow();
  });
});
