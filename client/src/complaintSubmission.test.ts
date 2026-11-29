import { describe, expect, it, vi } from "vitest";
import type { ComplaintDraft, ComplaintReport } from "@nammafix/shared";
import { ComplaintApiError } from "./complaintApi.js";
import { createComplaintSubmission, submitAndRefreshHistory } from "./complaintSubmission.js";

const draft: ComplaintDraft = {
  description: "There is garbage piling up near Jayanagar.",
  category: "garbage",
  location: "Jayanagar",
  urgency: "medium"
};

const createdAt = new Date("2026-11-30T08:00:00.000Z");

function report(referenceId = "NMF-20261130-ABCDE"): ComplaintReport {
  return { ...draft, referenceId, createdAt: createdAt.toISOString(), status: "saved_locally" };
}

function randomSequence() {
  let index = 0;
  return () => (index++ % 36) / 36;
}

describe("PostgreSQL complaint confirmation", () => {
  it("posts a validated report with the existing ID and timestamp conventions", async () => {
    const createComplaint = vi.fn(async (request: ComplaintReport) => request);
    const submission = createComplaintSubmission({ api: { createComplaint, getComplaint: vi.fn() }, now: () => createdAt, random: randomSequence() });
    expect(await submission.submit(draft, [])).toEqual(report());
    expect(createComplaint).toHaveBeenCalledWith(report());
  });

  it("returns the actual reference ID from the successful API response", async () => {
    const returned = report("NMF-20261130-ABCDE");
    const submission = createComplaintSubmission({
      api: { createComplaint: vi.fn(async () => returned), getComplaint: vi.fn() },
      now: () => createdAt,
      random: randomSequence()
    });
    expect((await submission.submit(draft, [])).referenceId).toBe(returned.referenceId);
  });

  it("refreshes PostgreSQL history after successful creation, and never after failure", async () => {
    const saved = report();
    const refresh = vi.fn(async () => undefined);
    await expect(submitAndRefreshHistory(async () => saved, draft, [], refresh)).resolves.toEqual(saved);
    expect(refresh).toHaveBeenCalledTimes(1);
    const failedRefresh = vi.fn(async () => undefined);
    await expect(submitAndRefreshHistory(async () => { throw new Error("offline"); }, draft, [], failedRefresh)).rejects.toThrow("offline");
    expect(failedRefresh).not.toHaveBeenCalled();
  });

  it("prevents duplicate POSTs when confirmation is clicked repeatedly", async () => {
    let release!: (value: ComplaintReport) => void;
    const createComplaint = vi.fn(() => new Promise<ComplaintReport>((resolve) => { release = resolve; }));
    const submission = createComplaintSubmission({ api: { createComplaint, getComplaint: vi.fn() }, now: () => createdAt, random: randomSequence() });
    const first = submission.submit(draft, []);
    const second = submission.submit(draft, []);
    expect(createComplaint).toHaveBeenCalledTimes(1);
    release(report());
    await expect(Promise.all([first, second])).resolves.toEqual([report(), report()]);
  });

  it("reconciles a conflict for the same report and avoids a duplicate record", async () => {
    const saved = report();
    const createComplaint = vi.fn().mockRejectedValueOnce(new ComplaintApiError("conflict", 409));
    const getComplaint = vi.fn(async () => saved);
    const submission = createComplaintSubmission({ api: { createComplaint, getComplaint }, now: () => createdAt, random: randomSequence() });
    await expect(submission.submit(draft, [])).resolves.toEqual(saved);
    expect(createComplaint).toHaveBeenCalledTimes(1);
    expect(getComplaint).toHaveBeenCalledWith(saved.referenceId);
  });

  it("generates a fresh ID after a genuine reference conflict", async () => {
    const createComplaint = vi.fn()
      .mockRejectedValueOnce(new ComplaintApiError("conflict", 409))
      .mockImplementationOnce(async (value: ComplaintReport) => value);
    const getComplaint = vi.fn().mockRejectedValue(new ComplaintApiError("not-found", 404));
    const submission = createComplaintSubmission({ api: { createComplaint, getComplaint }, now: () => createdAt, random: randomSequence() });
    const saved = await submission.submit(draft, []);
    expect(saved.referenceId).toBe("NMF-20261130-FGHIJ");
    expect(createComplaint).toHaveBeenCalledTimes(2);
  });

  it("propagates unauthorized responses for the existing session-expiry handler", async () => {
    const submission = createComplaintSubmission({
      api: { createComplaint: vi.fn().mockRejectedValue(new ComplaintApiError("unauthorized", 401)), getComplaint: vi.fn() },
      now: () => createdAt,
      random: randomSequence()
    });
    await expect(submission.submit(draft, [])).rejects.toMatchObject({ code: "unauthorized" });
  });

  it("keeps network and server failures retryable without claiming success", async () => {
    const createComplaint = vi.fn()
      .mockRejectedValueOnce(new ComplaintApiError("network"))
      .mockImplementationOnce(async (value: ComplaintReport) => value);
    const submission = createComplaintSubmission({ api: { createComplaint, getComplaint: vi.fn() }, now: () => createdAt, random: randomSequence() });
    await expect(submission.submit(draft, [])).rejects.toMatchObject({ code: "network" });
    expect(await submission.submit(draft, [])).toEqual(report());
    expect(createComplaint.mock.calls[0]?.[0].referenceId).toBe(createComplaint.mock.calls[1]?.[0].referenceId);
  });

  it("does not accept invalid complaint data for submission", async () => {
    const createComplaint = vi.fn();
    const submission = createComplaintSubmission({ api: { createComplaint, getComplaint: vi.fn() } });
    await expect(submission.submit({ ...draft, location: " " }, [])).rejects.toMatchObject({ code: "invalid-request" });
    expect(createComplaint).not.toHaveBeenCalled();
  });
});
