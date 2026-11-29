import { complaintDraftSchema, complaintReportSchema, type Category, type ComplaintDraft, type ComplaintReport, type Language, type Urgency } from "@nammafix/shared";

export type ComplaintFlowStage = "details" | "review" | "confirmed";

export interface EditableComplaint {
  description: string;
  category: Category | "";
  location: string;
  urgency: Urgency;
}

export interface ComplaintFlowState {
  language: Language;
  stage: ComplaintFlowStage;
  analyzed: boolean;
  draft: EditableComplaint;
  report: ComplaintReport | null;
}

export type ComplaintFlowAction =
  | { type: "set-language"; language: Language }
  | { type: "set-description"; description: string }
  | { type: "append-speech"; text: string }
  | { type: "set-category"; category: Category | "" }
  | { type: "set-location"; location: string }
  | { type: "set-urgency"; urgency: Urgency }
  | { type: "apply-extraction"; category: Category | ""; location: string; urgency: Urgency }
  | { type: "open-review" }
  | { type: "back-to-edit" }
  | { type: "edit-existing"; report: ComplaintReport }
  | { type: "start-new" }
  | { type: "confirm"; report: ComplaintReport };

export const initialComplaintFlow: ComplaintFlowState = {
  language: "en",
  stage: "details",
  analyzed: false,
  draft: { description: "", category: "", location: "", urgency: "medium" },
  report: null
};

export function validateReviewDraft(draft: EditableComplaint): ComplaintDraft | null {
  const result = complaintDraftSchema.safeParse(draft);
  return result.success ? result.data : null;
}

export function isReviewEligible(draft: EditableComplaint): boolean {
  return validateReviewDraft(draft) !== null;
}

export function complaintFlowReducer(state: ComplaintFlowState, action: ComplaintFlowAction): ComplaintFlowState {
  switch (action.type) {
    case "set-language":
      return { ...state, language: action.language };
    case "set-description":
      return { ...state, stage: "details", draft: { ...state.draft, description: action.description } };
    case "append-speech": {
      const speech = action.text.trim();
      if (!speech) return state;
      const existing = state.draft.description;
      return { ...state, stage: "details", draft: { ...state.draft, description: `${existing}${existing && !/\s$/.test(existing) ? " " : ""}${speech}` } };
    }
    case "set-category":
      return { ...state, stage: "details", draft: { ...state.draft, category: action.category } };
    case "set-location":
      return { ...state, stage: "details", draft: { ...state.draft, location: action.location } };
    case "set-urgency":
      return { ...state, stage: "details", draft: { ...state.draft, urgency: action.urgency } };
    case "apply-extraction":
      return {
        ...state,
        stage: "details",
        analyzed: true,
        draft: { ...state.draft, category: action.category, location: action.location, urgency: action.urgency }
      };
    case "open-review":
      return state.stage === "details" && state.analyzed && isReviewEligible(state.draft)
        ? { ...state, stage: "review" }
        : state;
    case "back-to-edit":
      return state.stage === "review" || state.stage === "confirmed" ? { ...state, stage: "details" } : state;
    case "edit-existing":
      if (!complaintReportSchema.safeParse(action.report).success) return state;
      return {
        ...state,
        stage: "details",
        analyzed: true,
        draft: {
          description: action.report.description,
          category: action.report.category,
          location: action.report.location,
          urgency: action.report.urgency
        },
        report: action.report
      };
    case "start-new":
      return { ...initialComplaintFlow, language: state.language };
    case "confirm":
      if (state.stage !== "review" || !isReviewEligible(state.draft)) return state;
      if (!complaintReportSchema.safeParse(action.report).success) return state;
      if (action.report.description !== state.draft.description || action.report.category !== state.draft.category || action.report.location !== state.draft.location || action.report.urgency !== state.draft.urgency) return state;
      return { ...state, stage: "confirmed", report: action.report };
  }
}
