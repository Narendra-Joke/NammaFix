import { describe, expect, it } from "vitest";
import { complaintDraftSchema, complaintReportSchema, extractComplaint, languageSchema, nextMissingField } from "../src/index.js";

describe("supported interface languages", () => {
  it("accepts Marathi alongside the existing languages", () => {
    expect(["en", "hi", "kn", "mr"].map((language) => languageSchema.safeParse(language).success)).toEqual([true, true, true, true]);
  });
});

describe("deterministic multilingual complaint extraction", () => {
  it.each(["pothole", "pot hole", "path hole"])("classifies the English pothole variant %s", (term) => {
    expect(extractComplaint(`There is one ${term} near Jayanagar.`, "en").category).toBe("pothole");
  });

  it.each([
    ["There are potholes on MG Road.", "pothole", "en"],
    ["Garbage is piling up", "garbage", "en"], ["No water supply", "water", "en"], ["The streetlight is broken", "streetlight", "en"], ["The drain is blocked", "drainage", "en"],
    ["कचरा जमा है", "garbage", "hi"], ["पानी की समस्या है", "water", "hi"], ["स्ट्रीट लाइट बंद है", "streetlight", "hi"], ["नाली जाम है", "drainage", "hi"],
    ["सड़क पर खड्डे हैं", "pothole", "hi"],
    ["रस्त्यावर खड्डे आहेत", "pothole", "mr"], ["कचरा साचला आहे", "garbage", "mr"], ["पाणीपुरवठा बंद आहे", "water", "mr"], ["रस्त्यावरील दिवा बंद आहे", "streetlight", "mr"], ["गटार तुंबले आहे", "drainage", "mr"],
    ["ರಸ್ತೆಯಲ್ಲಿ ಗುಂಡಿಗಳು ಇವೆ", "pothole", "kn"], ["ಕಸ ತುಂಬಿದೆ", "garbage", "kn"], ["ನೀರಿನ ಪೂರೈಕೆ ಇಲ್ಲ", "water", "kn"], ["ಬೀದಿ ದೀಪಗಳು", "streetlight", "kn"], ["ಚರಂಡಿ ಮುಚ್ಚಿದೆ", "drainage", "kn"]
  ] as const)("detects %s as %s for %s", (description, category, language) => {
    expect(extractComplaint(description, language).category).toBe(category);
  });

  it.each(["pothole", "potholes", "pot hole", "pot holes", "path hole", "path holes"])("supports singular/plural pothole term %s", (term) => {
    expect(extractComplaint(`A ${term} is on the road.`, "en").category).toBe("pothole");
  });

  it.each(["खड्डा", "खड्डे", "खड्डों"])("recognizes Hindi/Marathi pothole form %s", (term) => {
    expect(extractComplaint(`यहाँ ${term} है`, "hi").category).toBe("pothole");
  });

  it.each([
    ["road damage", "road_damage", "en"], ["damaged road", "road_damage", "en"],
    ["सड़क खराब है", "road_damage", "hi"], ["रास्ता खराब है", "road_damage", "hi"],
    ["रस्ता खराब आहे", "road_damage", "mr"], ["रस्ता तुटला आहे", "road_damage", "mr"],
    ["ರಸ್ತೆ ಹಾಳಾಗಿದೆ", "road_damage", "kn"], ["ಕೆಟ್ಟ ರಸ್ತೆ", "road_damage", "kn"]
  ] as const)("recognizes road damage in %s", (description, category, language) => {
    expect(extractComplaint(description, language).category).toBe(category);
  });

  it.each([
    ["BTM Layout mein garbage problem hai", "garbage", "BTM Layout", "hi"],
    ["Jayanagar hatra kasa tumbide", "garbage", "Jayanagar", "kn"],
    ["खड्डे near Whitefield", "pothole", "Whitefield", "mr"],
    ["Jayanagar hatra khadde ide", "pothole", "Jayanagar", "kn"],
    ["Jayanagar alli neeru illa", "water", "Jayanagar", "kn"],
    ["Jayanagar hatra beedi deepa broken", "streetlight", "Jayanagar", "kn"],
    ["Jayanagar hatra nali jam ide", "drainage", "Jayanagar", "kn"]
  ] as const)("handles mixed or transliterated text: %s", (description, category, location, language) => {
    expect(extractComplaint(description, language)).toMatchObject({ category, location });
  });

  it("extracts the named locality ahead of a generic landmark in the voice transcript", () => {
    const result = extractComplaint("hey in my area in Krishnappa Garden there is one path hole in front of my PG", "en");
    expect(result.category).toBe("pothole");
    expect(result.location).toBe("Krishnappa Garden");
  });

  it("extracts category, location, and high urgency from English", () => {
    const result = extractComplaint("There is a pothole near Jayanagar 4th Block. It is dangerous.", "en");
    expect(result).toMatchObject({ category: "pothole", location: "Jayanagar 4th Block", urgency: "high" });
  });

  it("removes the speaker's house context and keeps the locality", () => {
    const result = extractComplaint("There is a big pothole near my house in BTM Layout.", "en");
    expect(result.location).toBe("BTM Layout");
  });

  it("does not guess a location from a generic landmark", () => {
    const result = extractComplaint("There is garbage near my house.", "en");
    expect(result.category).toBe("garbage");
    expect(result.location).toBe("");
    expect(nextMissingField(result.category, result.location)).toBe("location");
  });

  it("extracts a Hindi locality after an explicit place indicator", () => {
    const result = extractComplaint("मेरे इलाके में कचरा जमा है, जगह जयनगर है।", "hi");
    expect(result.location).toBe("जयनगर");
  });

  it("extracts the locality before Hindi mein and excludes the complaint text that follows", () => {
    const result = extractComplaint("हे इधर मेरे घर घर के सामने कृष्णप्पा गार्डन में बहुत सारे खड़े हैं रोड पर", "hi");
    expect(result.location).toBe("कृष्णप्पा गार्डन");
  });

  it.each([
    ["BTM Layout में कचरा जमा है।", "BTM Layout"],
    ["जयनगर में सड़क पर गड्ढे हैं।", "जयनगर"]
  ])("extracts a Hindi locality before mein from %s", (description, expectedLocation) => {
    expect(extractComplaint(description, "hi").location).toBe(expectedLocation);
  });

  it("does not treat a generic Hindi area as a named locality", () => {
    expect(extractComplaint("मेरे इलाके में कचरा जमा है।", "hi").location).toBe("");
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
    ["BTM Layout मध्ये कचरा जमा आहे", "BTM Layout", "mr"],
    ["कचरा जमा आहे, Whitefield मध्ये", "Whitefield", "mr"],
    ["नाली जाम है, जगह जयनगर है", "जयनगर", "hi"],
    ["Garbage problem is reported in Electronic City", "Electronic City", "en"],
    ["On 5th Cross, a pothole is causing trouble", "5th Cross", "en"],
    ["Jayanagarನಲ್ಲಿ ಕಸ ತುಂಬಿದೆ", "Jayanagar", "kn"]
  ] as const)("extracts named locations across sentence positions: %s", (description, location, language) => {
    expect(extractComplaint(description, language).location).toBe(location);
  });

  it.each([
    ["मेरे इलाके में कचरा जमा है।", "hi"],
    ["हमारे इलाके में समस्या है।", "hi"],
    ["ನಮ್ಮ ರಸ್ತೆಯಲ್ಲಿ ಗುಂಡಿ ಇದೆ.", "kn"],
    ["ರಸ್ತೆ ಗುಂಡಿ ಇದೆ.", "kn"],
    ["There is a pothole near my house.", "en"],
    ["Garbage in my area", "en"],
    ["There is garbage near my home", "en"],
    ["मेरे घर के पास कचरा जमा है", "hi"],
    ["कचरा आहे, माझ्या घरी", "mr"],
    ["ನಮ್ಮ ರಸ್ತೆ ಹತ್ತಿರ ಕಸ ತುಂಬಿದೆ", "kn"]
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

  it("preserves Marathi keyword extraction with an English locality cue", () => {
    const result = extractComplaint("कचरा near Whitefield", "mr");
    expect(result).toMatchObject({ category: "garbage", location: "Whitefield" });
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

  it("leaves conflicting locality candidates blank for clarification", () => {
    const result = extractComplaint("Garbage near BTM Layout and broken streetlight in Jayanagar", "en");
    expect(result.location).toBe("");
    expect(nextMissingField("garbage", result.location)).toBe("location");
  });

  it("asks the existing category follow-up when a complaint reports multiple issues", () => {
    const result = extractComplaint("Garbage is piling up near Jayanagar and the streetlight is broken", "en");
    expect(result.category).toBeNull();
    expect(result.location).toBe("Jayanagar");
    expect(nextMissingField(result.category, result.location)).toBe("category");
  });

  it("uses medium by default and only marks high when a high cue is present", () => {
    expect(extractComplaint("Water supply is unavailable near Indiranagar", "en").urgency).toBe("medium");
    expect(extractComplaint("Minor drain issue near Indiranagar", "en").urgency).toBe("low");
    expect(extractComplaint("Dangerous open drain near Indiranagar", "en").urgency).toBe("high");
  });

  it.each(["This pothole is not urgent", "This is not an emergency", "The drain is not dangerous"])(
    "does not promote a negated high urgency cue: %s",
    (description) => expect(extractComplaint(description, "en").urgency).not.toBe("high")
  );

  it("keeps the existing low classification for explicitly not urgent", () => {
    expect(extractComplaint("This pothole is not urgent", "en").urgency).toBe("low");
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

describe("complaint report validation", () => {
  it("accepts a complete locally saved report with a reference and timestamp", () => {
    expect(complaintReportSchema.safeParse({
      description: "Garbage near Jayanagar",
      category: "garbage",
      location: "Jayanagar",
      urgency: "medium",
      referenceId: "NMF-20261129-A1B2C",
      createdAt: "2026-11-29T10:15:00.000Z",
      status: "saved_locally"
    }).success).toBe(true);
  });

  it("preserves the original complaint description rather than trimming it", () => {
    const original = "  Garbage near Jayanagar.  ";
    const parsed = complaintReportSchema.parse({
      description: original,
      category: "garbage",
      location: "Jayanagar",
      urgency: "medium",
      referenceId: "NMF-20261129-A1B2C",
      createdAt: "2026-11-29T10:15:00.000Z",
      status: "saved_locally"
    });
    expect(parsed.description).toBe(original);
  });

  it("rejects malformed references, timestamps, and statuses", () => {
    const validReport = {
      description: "Garbage near Jayanagar",
      category: "garbage",
      location: "Jayanagar",
      urgency: "medium",
      referenceId: "NMF-20261129-A1B2C",
      createdAt: "2026-11-29T10:15:00.000Z",
      status: "saved_locally"
    };
    expect(complaintReportSchema.safeParse({ ...validReport, referenceId: "bad-id" }).success).toBe(false);
    expect(complaintReportSchema.safeParse({ ...validReport, createdAt: "yesterday" }).success).toBe(false);
    expect(complaintReportSchema.safeParse({ ...validReport, status: "resolved" }).success).toBe(false);
  });
});
