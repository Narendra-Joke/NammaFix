import { describe, expect, it } from "vitest";
import {
  complaintFlowReducer,
  initialComplaintFlow,
  isReviewEligible,
  validateReviewDraft,
  type ComplaintFlowState
} from "./complaintFlow.js";

const validDraft = {
  description: "There is garbage near Jayanagar.",
  category: "garbage" as const,
  location: "Jayanagar",
  urgency: "medium" as const
};

function readyForReview(): ComplaintFlowState {
  return {
    ...initialComplaintFlow,
    analyzed: true,
    draft: { ...validDraft }
  };
}

describe("complaint review flow", () => {
  it("allows review only when the complete draft passes the shared schema", () => {
    expect(isReviewEligible(validDraft)).toBe(true);
    expect(isReviewEligible({ ...validDraft, location: " " })).toBe(false);
    expect(isReviewEligible({ ...validDraft, category: "" })).toBe(false);
    expect(validateReviewDraft(validDraft)).toEqual(validDraft);
  });

  it("does not enter review until details have been analyzed and validated", () => {
    const unanalyzed = complaintFlowReducer({ ...initialComplaintFlow, draft: { ...validDraft } }, { type: "open-review" });
    expect(unanalyzed.stage).toBe("details");

    const incomplete = complaintFlowReducer({ ...readyForReview(), draft: { ...validDraft, location: "" } }, { type: "open-review" });
    expect(incomplete.stage).toBe("details");

    expect(complaintFlowReducer(readyForReview(), { type: "open-review" }).stage).toBe("review");
  });

  it("keeps edited category, location, and urgency in the draft", () => {
    let state = readyForReview();
    state = complaintFlowReducer(state, { type: "set-category", category: "pothole" });
    state = complaintFlowReducer(state, { type: "set-location", location: "BTM Layout" });
    state = complaintFlowReducer(state, { type: "set-urgency", urgency: "high" });
    expect(state.draft).toEqual({ ...validDraft, category: "pothole", location: "BTM Layout", urgency: "high" });
    expect(state.stage).toBe("details");
  });

  it("returns from review to edit mode without losing the original complaint or extracted details", () => {
    const review = complaintFlowReducer(readyForReview(), { type: "open-review" });
    const edit = complaintFlowReducer(review, { type: "back-to-edit" });
    expect(edit.stage).toBe("details");
    expect(edit.draft).toEqual(validDraft);
  });

  it("changes interface language without translating or replacing the complaint draft", () => {
    const state = { ...readyForReview(), stage: "review" as const };
    const switched = complaintFlowReducer(state, { type: "set-language", language: "hi" });
    expect(switched.language).toBe("hi");
    expect(switched.stage).toBe("review");
    expect(switched.draft).toEqual(validDraft);
  });

  it("requires explicit confirmation from the review stage", () => {
    const details = readyForReview();
    expect(complaintFlowReducer(details, { type: "confirm" }).stage).toBe("details");

    const review = complaintFlowReducer(details, { type: "open-review" });
    expect(complaintFlowReducer(review, { type: "confirm" }).stage).toBe("confirmed");

    const invalidReview = { ...review, draft: { ...review.draft, location: " " } };
    expect(complaintFlowReducer(invalidReview, { type: "confirm" }).stage).toBe("review");
  });
});
