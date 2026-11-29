import { describe, expect, it } from "vitest";
import { historyCopy } from "./historyCopy.js";

describe("complaint history translations", () => {
  it.each(["en", "hi", "kn", "mr"] as const)("provides complete database-history messages in %s", (language) => {
    const copy = historyCopy[language];
    expect(Object.values(copy).every((message) => message.trim().length > 0)).toBe(true);
    expect(copy.status).toBeTruthy();
    expect(copy.anotherIssue).toBeTruthy();
    expect(copy.edit).toBeTruthy();
    expect(copy.explanation).toBeTruthy();
    expect(copy.loading).toBeTruthy();
    expect(copy.loaded).toBeTruthy();
    expect(copy.loadError).toBeTruthy();
    expect(copy.retry).toBeTruthy();
  });
  it("keeps the history heading translated for every supported language", () => {
    expect(new Set(Object.values(historyCopy).map((copy) => copy.title)).size).toBe(4);
  });
  it("provides a localized edit action in all four supported languages", () => {
    expect(Object.values(historyCopy).map((copy) => copy.edit)).toEqual([
      "Edit",
      "संपादित करें",
      "ತಿದ್ದುಪಡಿ ಮಾಡಿ",
      "संपादित करा"
    ]);
  });
});
