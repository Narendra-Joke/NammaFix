import { describe, expect, it } from "vitest";
import { complaintDraftSchema, extractComplaint, languageSchema, nextMissingField } from "../src/index.js";

describe("supported interface languages", () => {
  it("accepts Marathi alongside the existing languages", () => {
    expect(["en", "hi", "kn", "mr"].map((language) => languageSchema.safeParse(language).success)).toEqual([true, true, true, true]);
  });
});

describe("deterministic multilingual complaint extraction", () => {
  it("extracts category, location, and high urgency from English", () => {
    const result = extractComplaint("There is a pothole near Jayanagar 4th Block. It is dangerous.", "en");
    expect(result).toMatchObject({ category: "pothole", location: "Jayanagar 4th Block", urgency: "high" });
  });

  it("removes the speaker's house context and keeps the locality", () => {
    const result = extractComplaint("There is a big pothole near my house in BTM Layout.", "en");
    expect(result.location).toBe("BTM Layout");
  });

  it("extracts a Hindi locality after an explicit place indicator", () => {
    const result = extractComplaint("मेरे इलाके में कचरा जमा है, जगह जयनगर है।", "hi");
    expect(result.location).toBe("जयनगर");
  });

  it("extracts a Kannada locality with a location suffix", () => {
    const result = extractComplaint("ನಮ್ಮ ರಸ್ತೆಯಲ್ಲಿ ಗುಂಡಿ ಇದೆ, ಜಯನಗರದಲ್ಲಿ.", "kn");
    expect(result.location).toBe("ಜಯನಗರ");
  });

  it("extracts a locality at the beginning of mixed-language text", () => {
    const result = extractComplaint("BTM Layout mein garbage problem hai.", "hi");
    expect(result.location).toBe("BTM Layout");
  });

  it.each([
    ["मेरे इलाके में कचरा जमा है।", "hi"],
    ["हमारे इलाके में समस्या है।", "hi"],
    ["ನಮ್ಮ ರಸ್ತೆಯಲ್ಲಿ ಗುಂಡಿ ಇದೆ.", "kn"],
    ["ರಸ್ತೆ ಗುಂಡಿ ಇದೆ.", "kn"],
    ["There is a pothole near my house.", "en"],
    ["Garbage in my area", "en"]
  ] as const)("does not guess a locality for generic wording: %s", (description, language) => {
    expect(extractComplaint(description, language).location).toBe("");
  });

  it.each([
    ["Garbage is piling up near my home in Whitefield.", "Whitefield"],
    ["A streetlight is broken at my house in Electronic City.", "Electronic City"],
    ["There is a water problem near my house, in Jayanagar 4th Block.", "Jayanagar 4th Block"],
    ["A pothole is near Jayanagar.", "Jayanagar"]
  ])("preserves locality names in %s", (description, expectedLocation) => {
    expect(extractComplaint(description, "en").location).toBe(expectedLocation);
  });

  it("extracts Hindi issue, location, and urgency", () => {
    const result = extractComplaint("जय नगर के पास कचरा जमा है, यह खतरनाक है", "hi");
    expect(result).toMatchObject({ category: "garbage", location: "जय नगर", urgency: "high" });
  });

  it("extracts Kannada issue and a location before a Kannada cue", () => {
    const result = extractComplaint("ವಾರ್ಡ್ 12 ಬಳಿ ಕಸ ತುಂಬಿದೆ", "kn");
    expect(result).toMatchObject({ category: "garbage", location: "ವಾರ್ಡ್ 12", urgency: "medium" });
  });

  it("handles mixed-language text without treating the issue as the location", () => {
    const result = extractComplaint("Jayanagar ಬಳಿ garbage is piling up", "kn");
    expect(result).toMatchObject({ category: "garbage", location: "Jayanagar", urgency: "medium" });
  });

  it("recognizes common transliterated words", () => {
    const result = extractComplaint("Jayanagar hatra kasa tumba ide", "kn");
    expect(result).toMatchObject({ category: "garbage", location: "Jayanagar", urgency: "medium" });
  });

  it("leaves an uncertain location blank instead of guessing", () => {
    const result = extractComplaint("Garbage is piling up", "en");
    expect(result.category).toBe("garbage");
    expect(result.location).toBe("");
    expect(nextMissingField(result.category, result.location)).toBe("location");
  });

  it("detects a missing category and asks for it before the location", () => {
    const result = extractComplaint("Something is wrong near MG Road", "en");
    expect(result.category).toBeNull();
    expect(result.location).toBe("MG Road");
    expect(nextMissingField(result.category, result.location)).toBe("category");
  });

  it("uses medium by default and only marks high when a high cue is present", () => {
    expect(extractComplaint("Water supply is unavailable near Indiranagar", "en").urgency).toBe("medium");
    expect(extractComplaint("Minor drain issue near Indiranagar", "en").urgency).toBe("low");
    expect(extractComplaint("Dangerous open drain near Indiranagar", "en").urgency).toBe("high");
  });
});

describe("complaint draft validation", () => {
  const validDraft = { description: "Garbage near Jayanagar", category: "garbage", location: "Jayanagar", urgency: "medium" };

  it("accepts complete editable complaint details", () => {
    expect(complaintDraftSchema.safeParse(validDraft).success).toBe(true);
  });

  it("rejects missing required data, invalid urgency, and the removed normal value", () => {
    expect(complaintDraftSchema.safeParse({ ...validDraft, location: " " }).success).toBe(false);
    expect(complaintDraftSchema.safeParse({ ...validDraft, category: "" }).success).toBe(false);
    expect(complaintDraftSchema.safeParse({ ...validDraft, urgency: "normal" }).success).toBe(false);
    expect(complaintDraftSchema.safeParse({ ...validDraft, urgency: "urgent" }).success).toBe(false);
  });
});
