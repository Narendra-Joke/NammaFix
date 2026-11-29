import type { Language } from "@nammafix/shared";

export const recognitionLocale: Record<Language, string> = {
  en: "en-IN",
  hi: "hi-IN",
  kn: "kn-IN",
  mr: "mr-IN"
};

export type SpeechProblem = "unsupported" | "permissionDenied" | "noSpeech" | "serviceError" | "unexpectedEnd";

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0?: { transcript?: string };
}

export interface SpeechRecognitionEventLike {
  resultIndex?: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;
export interface SpeechRecognitionWindow {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

export function getSpeechRecognitionConstructor(host: SpeechRecognitionWindow): SpeechRecognitionConstructor | undefined {
  return host.SpeechRecognition ?? host.webkitSpeechRecognition;
}

export function appendRecognizedSpeech(existing: string, recognized: string): string {
  const speech = recognized.trim();
  if (!speech) return existing;
  if (!existing) return speech;
  return `${existing}${/\s$/.test(existing) ? "" : " "}${speech}`;
}

export function getFinalSpeech(event: SpeechRecognitionEventLike): string {
  const finalParts: string[] = [];
  for (let index = event.resultIndex ?? 0; index < event.results.length; index += 1) {
    const result = event.results[index];
    const transcript = result?.[0]?.transcript?.trim();
    if (result?.isFinal && transcript) finalParts.push(transcript);
  }
  return finalParts.join(" ");
}

export function classifySpeechProblem(code: string): SpeechProblem | null {
  if (code === "not-allowed") return "permissionDenied";
  if (code === "no-speech") return "noSpeech";
  if (["network", "language-not-supported", "audio-capture"].includes(code)) return "serviceError";
  if (code === "aborted") return null;
  return "serviceError";
}
