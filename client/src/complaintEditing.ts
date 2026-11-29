import { complaintDraftSchema, complaintReportSchema, type ComplaintDraft, type ComplaintReport } from "@nammafix/shared";
import { ComplaintApiError, getComplaint, updateComplaint } from "./complaintApi.js";

export interface ComplaintEditingApi {
  getComplaint(referenceId: string): Promise<ComplaintReport>;
  updateComplaint(referenceId: string, report: ComplaintReport): Promise<ComplaintReport>;
}

export function createComplaintEditor(api: ComplaintEditingApi = { getComplaint, updateComplaint }) {
  let pending: Promise<ComplaintReport> | null = null;

  async function update(existingReportInput: ComplaintReport, draftInput: ComplaintDraft): Promise<ComplaintReport> {
    if (pending) return pending;
    const existingResult = complaintReportSchema.safeParse(existingReportInput);
    const draftResult = complaintDraftSchema.safeParse(draftInput);
    if (!existingResult.success || !draftResult.success) throw new ComplaintApiError("invalid-request");
    const existingReport = existingResult.data;
    const draft = draftResult.data;

    const operation = updateExisting(existingReport, draft);
    pending = operation;
    try {
      return await operation;
    } finally {
      pending = null;
    }
  }

  async function updateExisting(existingReport: ComplaintReport, draft: ComplaintDraft): Promise<ComplaintReport> {
    // A locally cached/stale report is never sent as an update unless the server confirms it exists.
    const databaseReport = await api.getComplaint(existingReport.referenceId);
    if (databaseReport.referenceId !== existingReport.referenceId) throw new ComplaintApiError("invalid-response");

    const updated = complaintReportSchema.safeParse({
      ...draft,
      referenceId: existingReport.referenceId,
      createdAt: existingReport.createdAt,
      status: existingReport.status
    });
    if (!updated.success) throw new ComplaintApiError("invalid-request");
    return api.updateComplaint(existingReport.referenceId, updated.data);
  }

  return { update };
}

export async function updateAndRefreshHistory(
  update: (report: ComplaintReport, draft: ComplaintDraft) => Promise<ComplaintReport>,
  report: ComplaintReport,
  draft: ComplaintDraft,
  refreshHistory: () => Promise<unknown>
): Promise<ComplaintReport> {
  const updated = await update(report, draft);
  try {
    await refreshHistory();
  } catch {
    // The PUT response confirms the update; history can be refreshed separately.
  }
  return updated;
}
