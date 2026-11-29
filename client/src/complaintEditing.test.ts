import { describe, expect, it, vi } from "vitest";
import type { ComplaintDraft, ComplaintReport } from "@nammafix/shared";
import { ComplaintApiError } from "./complaintApi.js";
import { createComplaintEditor, updateAndRefreshHistory } from "./complaintEditing.js";

const original: ComplaintReport = {
  referenceId: "NMF-20261128-ABCDE",
  description: "There is a pothole near Jayanagar.",
  category: "pothole",
  location: "Jayanagar",
  urgency: "medium",
  createdAt: "2026-11-28T08:00:00.000Z",
  status: "saved_locally"
};

const edited: ComplaintDraft = {
  description: "A large pothole is still present near Jayanagar.",
  category: "road_damage",
  location: "Jayanagar 4th Block",
  urgency: "high"
};

describe("PostgreSQL complaint editing", () => {
  it("verifies existence and updates only editable fields while preserving the original ID and creation time", async () => {
    const getComplaint = vi.fn(async () => original);
    const updateComplaint = vi.fn(async (_id: string, report: ComplaintReport) => report);
    const editor = createComplaintEditor({ getComplaint, updateComplaint });
    const result = await editor.update(original, edited);
    expect(getComplaint).toHaveBeenCalledWith(original.referenceId);
    expect(updateComplaint).toHaveBeenCalledWith(original.referenceId, {
      ...edited,
      referenceId: original.referenceId,
      createdAt: original.createdAt,
      status: original.status
    });
    expect(result.referenceId).toBe(original.referenceId);
    expect(result.createdAt).toBe(original.createdAt);
  });

  it("does not send PUT when the complaint no longer exists", async () => {
    const updateComplaint = vi.fn();
    const editor = createComplaintEditor({
      getComplaint: vi.fn().mockRejectedValue(new ComplaintApiError("not-found", 404)),
      updateComplaint
    });
    await expect(editor.update(original, edited)).rejects.toMatchObject({ code: "not-found" });
    expect(updateComplaint).not.toHaveBeenCalled();
  });

  it("deduplicates overlapping confirmations into one GET and one PUT", async () => {
    let resolveUpdate!: (value: ComplaintReport) => void;
    const getComplaint = vi.fn(async () => original);
    const updateComplaint = vi.fn(() => new Promise<ComplaintReport>((resolve) => { resolveUpdate = resolve; }));
    const editor = createComplaintEditor({ getComplaint, updateComplaint });
    const first = editor.update(original, edited);
    const second = editor.update(original, edited);
    await Promise.resolve();
    await Promise.resolve();
    expect(getComplaint).toHaveBeenCalledTimes(1);
    expect(updateComplaint).toHaveBeenCalledTimes(1);
    resolveUpdate({ ...original, ...edited });
    await expect(Promise.all([first, second])).resolves.toHaveLength(2);
  });

  it.each([
    ["unauthorized", 401],
    ["not-found", 404],
    ["conflict", 409],
    ["network", null],
    ["server", 500]
  ] as const)("propagates %s errors without reporting an update", async (code, status) => {
    const updateComplaint = vi.fn().mockRejectedValue(new ComplaintApiError(code, status));
    const editor = createComplaintEditor({ getComplaint: vi.fn(async () => original), updateComplaint });
    await expect(editor.update(original, edited)).rejects.toMatchObject({ code });
  });

  it("refreshes database history only after a successful PUT", async () => {
    const updated = { ...original, ...edited };
    const refresh = vi.fn(async () => undefined);
    const editor = createComplaintEditor({ getComplaint: vi.fn(async () => original), updateComplaint: vi.fn(async () => updated) });
    await expect(updateAndRefreshHistory(editor.update, original, edited, refresh)).resolves.toEqual(updated);
    expect(refresh).toHaveBeenCalledTimes(1);

    const failedRefresh = vi.fn(async () => undefined);
    const failedEditor = createComplaintEditor({
      getComplaint: vi.fn(async () => original),
      updateComplaint: vi.fn().mockRejectedValue(new ComplaintApiError("server", 500))
    });
    await expect(updateAndRefreshHistory(failedEditor.update, original, edited, failedRefresh)).rejects.toMatchObject({ code: "server" });
    expect(failedRefresh).not.toHaveBeenCalled();
  });

});
