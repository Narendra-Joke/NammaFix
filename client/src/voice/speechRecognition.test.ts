import { describe, expect, it } from "vitest";
import {
  appendRecognizedSpeech,
  classifySpeechProblem,
  getFinalSpeech,
  getSpeechRecognitionConstructor,
  recognitionLocale,
  type SpeechRecognitionConstructor
} from "./speechRecognition.js";

describe("speech recognition helpers", () => {
  it("maps every interface language to its India recognition locale", () => {
    expect(recognitionLocale).toEqual({ en: "en-IN", hi: "hi-IN", kn: "kn-IN", mr: "mr-IN" });
  });

  it("reports unsupported when neither browser constructor exists", () => {
    expect(getSpeechRecognitionConstructor({})).toBeUndefined();
  });

  it("uses the prefixed browser constructor when that is the supported API", () => {
    class MockRecognition {
      lang = "";
      continuous = false;
      interimResults = false;
      onstart = null;
      onresult = null;
      onerror = null;
      onend = null;
      start() {}
      stop() {}
    }
    expect(getSpeechRecognitionConstructor({ webkitSpeechRecognition: MockRecognition as SpeechRecognitionConstructor })).toBe(MockRecognition);
  });

  it("collects final speech only and appends without deleting existing text", () => {
    const speech = getFinalSpeech({
      resultIndex: 0,
      results: [
        { isFinal: true, 0: { transcript: "There is a pothole" } },
        { isFinal: false, 0: { transcript: "near Jayanagar" } }
      ]
    });
    expect(speech).toBe("There is a pothole");
    expect(appendRecognizedSpeech("Please fix the streetlight", speech)).toBe("Please fix the streetlight There is a pothole");
    expect(appendRecognizedSpeech("Existing text ", "new words")).toBe("Existing text new words");
  });

  it("maps microphone, no-speech, network, and abort errors", () => {
    expect(classifySpeechProblem("not-allowed")).toBe("permissionDenied");
    expect(classifySpeechProblem("no-speech")).toBe("noSpeech");
    expect(classifySpeechProblem("network")).toBe("serviceError");
    expect(classifySpeechProblem("service-not-allowed")).toBe("serviceError");
    expect(classifySpeechProblem("aborted")).toBeNull();
  });
});
