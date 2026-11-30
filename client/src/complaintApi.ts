import {
  complaintReportSchema,
  type ComplaintReport
} from "@nammafix/shared";

export type ComplaintApiErrorCode =
  | "unauthorized"
  | "not-found"
  | "conflict"
  | "complaint-limit"
  | "server"
  | "http"
  | "invalid-request"
  | "invalid-response"
  | "network";

export class ComplaintApiError extends Error {
  constructor(readonly code: ComplaintApiErrorCode, readonly status: number | null = null, message?: string) {
    super(message ?? complaintApiErrorMessage(code));
    this.name = "ComplaintApiError";
  }
}

function complaintApiErrorMessage(code: ComplaintApiErrorCode): string {
  switch (code) {
    case "unauthorized": return "Authentication is required to access complaints.";
    case "not-found": return "The requested complaint was not found.";
    case "conflict": return "A complaint with this reference ID already exists.";
    case "complaint-limit": return "This is a testing site. Currently, you can create a maximum of 5 complaints per user. To submit another complaint, please delete an existing one first.";
    case "server": return "The complaint service could not complete the request.";
    case "http": return "The complaint request was rejected.";
    case "invalid-request": return "The complaint data is invalid.";
    case "invalid-response": return "The complaint service returned invalid data.";
    case "network": return "Could not connect to the complaint service.";
  }
}

function httpErrorCode(status: number): ComplaintApiErrorCode {
  if (status === 401) return "unauthorized";
  if (status === 404) return "not-found";
  if (status === 409) return "conflict";
  if (status >= 500) return "server";
  return "http";
}

type FetchLike = typeof fetch;

async function request(fetcher: FetchLike, path: string, init: RequestInit = {}): Promise<Response> {
  try {
    return await fetcher(path, { ...init, credentials: "include" });
  } catch {
    throw new ComplaintApiError("network");
  }
}

async function requireOk(response: Response): Promise<void> {
  if (response.ok) return;
  if (response.status === 409) {
    try {
      const body = await response.json() as { code?: unknown; error?: unknown };
      if (body.code === "COMPLAINT_LIMIT" && typeof body.error === "string") {
        throw new ComplaintApiError("complaint-limit", response.status, body.error);
      }
    } catch (error) {
      if (error instanceof ComplaintApiError) throw error;
    }
  }
  throw new ComplaintApiError(httpErrorCode(response.status), response.status);
}

interface SafeSchema<T> {
  safeParse(value: unknown): { success: true; data: T } | { success: false };
}

async function validatedJson<T>(response: Response, schema: SafeSchema<T>): Promise<T> {
  let body: unknown;
  try {
    body = await response.json() as unknown;
  } catch {
    throw new ComplaintApiError("invalid-response", response.status);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ComplaintApiError("invalid-response", response.status);
  return parsed.data;
}

function validateReferenceId(referenceId: string): string {
  const parsed = complaintReportSchema.shape.referenceId.safeParse(referenceId);
  if (!parsed.success) throw new ComplaintApiError("invalid-request");
  return parsed.data;
}

function validateReport(report: ComplaintReport): ComplaintReport {
  const parsed = complaintReportSchema.safeParse(report);
  if (!parsed.success) throw new ComplaintApiError("invalid-request");
  return parsed.data;
}

export function createComplaintApi(fetcher: FetchLike = fetch) {
  return {
    async listComplaints(): Promise<ComplaintReport[]> {
      const response = await request(fetcher, "/api/complaints", { method: "GET" });
      await requireOk(response);
      return validatedJson(response, complaintReportSchema.array());
    },

    async getComplaint(referenceId: string): Promise<ComplaintReport> {
      const id = validateReferenceId(referenceId);
      const response = await request(fetcher, `/api/complaints/${encodeURIComponent(id)}`, { method: "GET" });
      await requireOk(response);
      return validatedJson(response, complaintReportSchema);
    },

    async createComplaint(report: ComplaintReport): Promise<ComplaintReport> {
      const validReport = validateReport(report);
      const response = await request(fetcher, "/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validReport)
      });
      await requireOk(response);
      return validatedJson(response, complaintReportSchema);
    },

    async updateComplaint(referenceId: string, report: ComplaintReport): Promise<ComplaintReport> {
      const id = validateReferenceId(referenceId);
      const validReport = validateReport(report);
      if (validReport.referenceId !== id) throw new ComplaintApiError("invalid-request");
      const response = await request(fetcher, `/api/complaints/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validReport)
      });
      await requireOk(response);
      return validatedJson(response, complaintReportSchema);
    },

    async deleteComplaint(referenceId: string): Promise<void> {
      const id = validateReferenceId(referenceId);
      const response = await request(fetcher, `/api/complaints/${encodeURIComponent(id)}`, { method: "DELETE" });
      await requireOk(response);
      if (response.status !== 204) throw new ComplaintApiError("invalid-response", response.status);
    }
  };
}

const complaintApi = createComplaintApi();

export const listComplaints = complaintApi.listComplaints;
export const getComplaint = complaintApi.getComplaint;
export const createComplaint = complaintApi.createComplaint;
export const updateComplaint = complaintApi.updateComplaint;
export const deleteComplaint = complaintApi.deleteComplaint;
