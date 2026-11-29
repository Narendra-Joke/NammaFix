import { z } from "zod";
import {
  categorySchema,
  complaintDraftSchema,
  complaintReportSchema,
  languageSchema,
  urgencySchema,
  type Language
} from "@nammafix/shared";
import type { ComplaintFlowState, ComplaintFlowStage, EditableComplaint } from "./complaintFlow.js";
import { initialComplaintFlow } from "./complaintFlow.js";

export const COMPLAINT_DRAFT_SESSION_KEY = "nammafix.complaint-draft.v1";

export interface SessionStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const temporaryDraftSchema = z.object({
  version: z.literal(1),
  language: languageSchema,
  stage: z.enum(["details", "review"]),
  analyzed: z.boolean(),
  draft: z.object({
    description: z.string(),
    category: categorySchema.or(z.literal("")),
    location: z.string(),
    urgency: urgencySchema
  }),
  report: complaintReportSchema.nullable()
}).strict();

function browserSessionStorage(): SessionStorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function clearComplaintDraftSession(storage: SessionStorageLike | null = browserSessionStorage()): void {
  try {
    storage?.removeItem(COMPLAINT_DRAFT_SESSION_KEY);
  } catch {
    // Storage can be disabled or full; do not interrupt complaint workflow.
  }
}

function validStageData(stage: ComplaintFlowStage, analyzed: boolean, draft: EditableComplaint): boolean {
  if (stage === "confirmed") return false;
  if (stage === "review") return analyzed && complaintDraftSchema.safeParse(draft).success;
  return true;
}

export function restoreComplaintDraftSession(
  storage: SessionStorageLike | null = browserSessionStorage()
): ComplaintFlowState | null {
  if (!storage) return null;
  let raw: string | null;
  try {
    raw = storage.getItem(COMPLAINT_DRAFT_SESSION_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;

  try {
    const parsed = temporaryDraftSchema.safeParse(JSON.parse(raw) as unknown);
    if (!parsed.success || !validStageData(parsed.data.stage, parsed.data.analyzed, parsed.data.draft)) {
      clearComplaintDraftSession(storage);
      return null;
    }
    return {
      language: parsed.data.language,
      stage: parsed.data.stage,
      analyzed: parsed.data.analyzed,
      draft: parsed.data.draft,
      report: parsed.data.report
    };
  } catch {
    clearComplaintDraftSession(storage);
    return null;
  }
}

export function initializeComplaintFlow(
  language: Language,
  storage: SessionStorageLike | null = browserSessionStorage()
): ComplaintFlowState {
  return restoreComplaintDraftSession(storage) ?? { ...initialComplaintFlow, language };
}

export function saveComplaintDraftSession(
  flow: ComplaintFlowState,
  storage: SessionStorageLike | null = browserSessionStorage()
): boolean {
  if (!storage) return false;
  if (flow.stage === "confirmed" || (!flow.draft.description.trim() && !flow.analyzed && !flow.report)) {
    clearComplaintDraftSession(storage);
    return true;
  }
  if (!validStageData(flow.stage, flow.analyzed, flow.draft)) return false;
  const parsed = temporaryDraftSchema.safeParse({
    version: 1,
    language: flow.language,
    stage: flow.stage,
    analyzed: flow.analyzed,
    draft: flow.draft,
    report: flow.report
  });
  if (!parsed.success) return false;
  try {
    storage.setItem(COMPLAINT_DRAFT_SESSION_KEY, JSON.stringify(parsed.data));
    return true;
  } catch {
    return false;
  }
}

export async function completeAndClearComplaintDraft<T>(
  persist: () => Promise<T>,
  storage: SessionStorageLike | null = browserSessionStorage()
): Promise<T> {
  const result = await persist();
  clearComplaintDraftSession(storage);
  return result;
}

