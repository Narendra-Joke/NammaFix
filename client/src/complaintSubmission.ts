import { complaintDraftSchema, complaintReportSchema, type ComplaintDraft, type ComplaintReport } from "@nammafix/shared";
import { ComplaintApiError, createComplaint, getComplaint } from "./complaintApi.js";
import { generateUniqueReferenceId } from "./referenceId.js";

export interface ComplaintSubmissionApi {
  createComplaint(report: ComplaintReport): Promise<ComplaintReport>;
  getComplaint(referenceId: string): Promise<ComplaintReport>;
}

export interface ComplaintSubmissionOptions {
  api?: ComplaintSubmissionApi;
  now?: () => Date;
  random?: () => number;
}

function sameComplaint(left: ComplaintReport, right: ComplaintReport): boolean {
  return left.referenceId === right.referenceId && left.description === right.description &&
    left.category === right.category && left.location === right.location && left.urgency === right.urgency &&
    left.createdAt === right.createdAt && left.status === right.status;
}

export function createComplaintSubmission(options: ComplaintSubmissionOptions = {}) {
  const api = options.api ?? { createComplaint, getComplaint };
  const now = options.now ?? (() => new Date());
  const random = options.random ?? Math.random;
  let pendingReport: ComplaintReport | null = null;
  let pendingPromise: Promise<ComplaintReport> | null = null;

  async function submit(draftInput: ComplaintDraft, existingIds: Iterable<string>): Promise<ComplaintReport> {
    const parsedDraft = complaintDraftSchema.safeParse(draftInput);
    if (!parsedDraft.success) throw new ComplaintApiError("invalid-request");
    const draft = parsedDraft.data;

    if (pendingPromise) return pendingPromise;
    if (!pendingReport || draftFieldsDiffer(pendingReport, draft)) {
      const createdAt = now();
      pendingReport = complaintReportSchema.parse({
        ...draft,
        referenceId: generateUniqueReferenceId(existingIds, createdAt, random),
        createdAt: createdAt.toISOString(),
        status: "saved_locally"
      });
    }

    const promise = submitWithCollisionHandling(pendingReport, existingIds);
    pendingPromise = promise;
    try {
      const saved = await promise;
      pendingReport = null;
      return saved;
    } finally {
      pendingPromise = null;
    }
  }

  async function submitWithCollisionHandling(initial: ComplaintReport, existingIds: Iterable<string>): Promise<ComplaintReport> {
    const reserved = new Set(existingIds);
    let candidate = initial;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        return await api.createComplaint(candidate);
      } catch (error) {
        if (!(error instanceof ComplaintApiError) || error.code !== "conflict") throw error;

        // A previous POST may have reached the server even if its response was lost.
        // Reconcile that ID before generating a replacement to avoid duplicate records.
        let existingReport: ComplaintReport | null = null;
        try {
          existingReport = await api.getComplaint(candidate.referenceId);
        } catch (lookupError) {
          if (!(lookupError instanceof ComplaintApiError && lookupError.code === "not-found")) throw lookupError;
        }
        if (existingReport && sameComplaint(existingReport, candidate)) return existingReport;

        reserved.add(candidate.referenceId);
        const createdAt = new Date(candidate.createdAt);
        candidate = complaintReportSchema.parse({
          ...candidate,
          referenceId: generateUniqueReferenceId(reserved, createdAt, random)
        });
        pendingReport = candidate;
      }
    }
    throw new ComplaintApiError("conflict", 409);
  }

  return {
    submit,
    reset(): void {
      if (pendingPromise) return;
      pendingReport = null;
    }
  };
}

function draftFieldsDiffer(report: ComplaintReport, draft: ComplaintDraft): boolean {
  return report.description !== draft.description || report.category !== draft.category ||
    report.location !== draft.location || report.urgency !== draft.urgency;
}

export async function submitAndRefreshHistory(
  submit: (draft: ComplaintDraft, existingIds: Iterable<string>) => Promise<ComplaintReport>,
  draft: ComplaintDraft,
  existingIds: Iterable<string>,
  refreshHistory: () => Promise<unknown>
): Promise<ComplaintReport> {
  const report = await submit(draft, existingIds);
  try {
    await refreshHistory();
  } catch {
    // Persistence is confirmed by the POST response; history can be retried separately.
  }
  return report;
}
