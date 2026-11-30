import { describe, expect, it } from "vitest";
import type { ComplaintReport } from "@nammafix/shared";
import { createComplaintApi } from "./complaintApi.js";

const report: ComplaintReport = {
  referenceId: "NMF-20261130-ABCDE",
  description: "There is garbage piling up near Jayanagar.",
  category: "garbage",
  location: "Jayanagar",
  urgency: "medium",
  createdAt: "2026-11-30T08:00:00.000Z",
  status: "saved_locally"
};

function mockFetch(response: Response | Error) {
  const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ input, init });
    if (response instanceof Error) throw response;
    return response;
  }) as typeof fetch;
  return { fetcher, calls };
}

function jsonResponse(status: number, value?: unknown): Response {
  return new Response(value === undefined ? null : JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

describe("typed complaint REST API client", () => {
  it("fetches and validates the newest-first complaint list with credentials", async () => {
    const mock = mockFetch(jsonResponse(200, [report]));
    expect(await createComplaintApi(mock.fetcher).listComplaints()).toEqual([report]);
    expect(mock.calls[0]?.input).toBe("/api/complaints");
    expect(mock.calls[0]?.init).toMatchObject({ method: "GET", credentials: "include" });
  });

  it("fetches one complaint by encoded reference ID with credentials", async () => {
    const mock = mockFetch(jsonResponse(200, report));
    expect(await createComplaintApi(mock.fetcher).getComplaint(report.referenceId)).toEqual(report);
    expect(mock.calls[0]?.input).toBe(`/api/complaints/${report.referenceId}`);
    expect(mock.calls[0]?.init).toMatchObject({ method: "GET", credentials: "include" });
  });

  it("creates a complaint using the existing report payload and validates the response", async () => {
    const mock = mockFetch(jsonResponse(201, report));
    expect(await createComplaintApi(mock.fetcher).createComplaint(report)).toEqual(report);
    expect(mock.calls[0]?.input).toBe("/api/complaints");
    expect(mock.calls[0]?.init).toMatchObject({
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" }
    });
    expect(JSON.parse(mock.calls[0]?.init?.body as string)).toEqual(report);
  });

  it("updates a complaint by reference ID with the existing request shape", async () => {
    const updated = { ...report, location: "Whitefield", urgency: "high" as const };
    const mock = mockFetch(jsonResponse(200, updated));
    expect(await createComplaintApi(mock.fetcher).updateComplaint(report.referenceId, updated)).toEqual(updated);
    expect(mock.calls[0]?.input).toBe(`/api/complaints/${report.referenceId}`);
    expect(mock.calls[0]?.init).toMatchObject({
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" }
    });
    expect(JSON.parse(mock.calls[0]?.init?.body as string)).toEqual(updated);
  });

  it("deletes a complaint and includes credentials", async () => {
    const mock = mockFetch(jsonResponse(204));
    await expect(createComplaintApi(mock.fetcher).deleteComplaint(report.referenceId)).resolves.toBeUndefined();
    expect(mock.calls[0]?.input).toBe(`/api/complaints/${report.referenceId}`);
    expect(mock.calls[0]?.init).toMatchObject({ method: "DELETE", credentials: "include" });
  });

  it("maps 401, 404, 409, and 500 responses to reusable errors", async () => {
    const cases = [
      { status: 401, code: "unauthorized" },
      { status: 404, code: "not-found" },
      { status: 409, code: "conflict" },
      { status: 500, code: "server" }
    ] as const;
    for (const item of cases) {
      const mock = mockFetch(jsonResponse(item.status, { error: "Internal details are not exposed." }));
      await expect(createComplaintApi(mock.fetcher).getComplaint(report.referenceId)).rejects.toMatchObject({
        name: "ComplaintApiError",
        code: item.code,
        status: item.status
      });
    }
  });

  it("preserves the backend's complaint limit message from the 409 response", async () => {
    const message = "This is a testing site. Currently, you can create a maximum of 5 complaints per user. To submit another complaint, please delete an existing one first.";
    const mock = mockFetch(jsonResponse(409, { code: "COMPLAINT_LIMIT", error: message }));
    await expect(createComplaintApi(mock.fetcher).createComplaint(report)).rejects.toMatchObject({
      code: "complaint-limit",
      status: 409,
      message
    });
  });

  it("rejects invalid API response data and invalid outgoing report data", async () => {
    const invalidList = mockFetch(jsonResponse(200, [{ ...report, urgency: "urgent" }]));
    await expect(createComplaintApi(invalidList.fetcher).listComplaints()).rejects.toMatchObject({ code: "invalid-response" });

    const invalidItem = mockFetch(jsonResponse(200, { ...report, referenceId: "bad-id" }));
    await expect(createComplaintApi(invalidItem.fetcher).getComplaint(report.referenceId)).rejects.toMatchObject({ code: "invalid-response" });

    const noCall = mockFetch(jsonResponse(201, report));
    await expect(createComplaintApi(noCall.fetcher).createComplaint({ ...report, category: "unknown" } as unknown as ComplaintReport))
      .rejects.toMatchObject({ code: "invalid-request" });
    expect(noCall.calls).toHaveLength(0);
  });

  it("rejects update reference mismatches and maps network failures", async () => {
    const noCall = mockFetch(jsonResponse(200, report));
    await expect(createComplaintApi(noCall.fetcher).updateComplaint("NMF-20261130-AAAAA", report))
      .rejects.toMatchObject({ code: "invalid-request" });
    expect(noCall.calls).toHaveLength(0);

    const offline = mockFetch(new TypeError("private network detail"));
    await expect(createComplaintApi(offline.fetcher).listComplaints()).rejects.toMatchObject({
      name: "ComplaintApiError",
      code: "network"
    });
  });
});
