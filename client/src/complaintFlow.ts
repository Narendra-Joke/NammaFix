import { complaintDraftSchema, type Category, type ComplaintDraft, type Language, type Urgency } from "@nammafix/shared";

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
  | { type: "confirm" };

export const initialComplaintFlow: ComplaintFlowState = {
  language: "en",
  stage: "details",
  analyzed: false,
  draft: { description: "", category: "", location: "", urgency: "medium" }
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
    case "confirm":
      return state.stage === "review" && isReviewEligible(state.draft) ? { ...state, stage: "confirmed" } : state;
  }
}
