import type { ComplaintReport } from "@nammafix/shared";
import { ComplaintApiError, listComplaints } from "./complaintApi.js";

export type ComplaintHistoryLoadStatus = "loading" | "loaded" | "failed";

export interface ComplaintHistoryState {
  status: ComplaintHistoryLoadStatus;
  reports: ComplaintReport[];
}

export type ComplaintHistoryAction =
  | { type: "load-start" }
  | { type: "load-success"; reports: ComplaintReport[] }
  | { type: "load-failure" };

export const initialComplaintHistoryState: ComplaintHistoryState = {
  status: "loading",
  reports: []
};

export function complaintHistoryReducer(
  state: ComplaintHistoryState,
  action: ComplaintHistoryAction
): ComplaintHistoryState {
  switch (action.type) {
    case "load-start":
      return { status: "loading", reports: [] };
    case "load-success":
      return { status: "loaded", reports: action.reports };
    case "load-failure":
      return { status: "failed", reports: [] };
  }
}

export type ComplaintHistoryLoader = () => Promise<ComplaintReport[]>;
export type ComplaintHistoryLoadResult =
  | { status: "loaded"; reports: ComplaintReport[] }
  | { status: "unauthorized" }
  | { status: "failed" };

let pendingLoader: ComplaintHistoryLoader | null = null;
let pendingResult: Promise<ComplaintHistoryLoadResult> | null = null;

export function loadComplaintHistory(loader: ComplaintHistoryLoader = listComplaints): Promise<ComplaintHistoryLoadResult> {
  if (pendingResult && pendingLoader === loader) return pendingResult;

  pendingLoader = loader;
  const request = Promise.resolve()
    .then(loader)
    .then<ComplaintHistoryLoadResult>((reports) => ({ status: "loaded", reports }))
    .catch<ComplaintHistoryLoadResult>((error: unknown) => {
      if (error instanceof ComplaintApiError && error.code === "unauthorized") return { status: "unauthorized" };
      return { status: "failed" };
    });
  pendingResult = request;
  void request.then(() => {
    if (pendingResult === request) {
      pendingResult = null;
      pendingLoader = null;
    }
  });
  return request;
}
