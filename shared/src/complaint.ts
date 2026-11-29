import type { Category, ExtractedComplaint, Language, MissingComplaintField, Urgency } from "./types.js";

type Rule = { category: Category; terms: string[] };

const categoryRules: Rule[] = [
  { category: "garbage", terms: ["garbage", "trash", "rubbish", "ಕಸ", "ಕಸದ", "कचरा", "कूड़ा", "kachra", "kasa"] },
  { category: "water", terms: ["water supply", "water problem", "no water", "पानी", "जलापूर्ति", "ನೀರು", "ನೀರಿನ", "neeru", "pani", "water"] },
  { category: "streetlight", terms: ["streetlight", "street light", "lamp post", "ಬೀದಿ ದೀಪ", "ವಿದ್ಯುತ್ ದೀಪ", "स्ट्रीट लाइट", "सड़क की बत्ती", "street light"] },
  { category: "drainage", terms: ["drain", "drainage", "sewage", "ಗಟಾರ", "ಚರಂಡಿ", "नाली", "गटर", "nali", "gutter"] },
  { category: "pothole", terms: ["pothole", "ಪಾಟ್‌ಹೋಲ್", "ಗುಂಡಿ", "गड्ढा", "pot hole", "path hole", "gundi", "gadde"] },
  { category: "road_damage", terms: ["road damage", "broken road", "damaged road", "roads are damaged", "ರಸ್ತೆ ಹಾಳಾಗಿದೆ", "ರಸ್ತೆ ಹಾಳು", "सड़क खराब", "टूटी सड़क", "रास्ता खराब", "ರಸ್ತೆ ಹಾಳಾಗಿದೆ", "raste haalagide"] }
];

const urgentTerms = ["dangerous", "urgent", "emergency", "accident", "injury", "ಅಪಾಯ", "ತುರ್ತು", "ಅಪಘಾತ", "खतरनाक", "तत्काल", "आपातकाल", "दुर्घटना", " ಅಪಾಯ", "urgent", "bahala apaya"];
const lowTerms = ["minor", "not urgent", "ಕಡಿಮೆ", "ಸಣ್ಣ ಸಮಸ್ಯೆ", "कम", "छोटी समस्या"];

function normalize(value: string): string {
  return value.toLocaleLowerCase().normalize("NFC").replace(/[.,!?;:()[\]{}]/g, " ").replace(/\s+/g, " ").trim();
}

function containsTerm(text: string, term: string): boolean {
  const normalizedTerm = normalize(term);
  if (/^[a-z0-9 ]+$/.test(normalizedTerm)) {
    return ` ${text} `.includes(` ${normalizedTerm} `);
  }
  return text.includes(normalizedTerm);
}

function detectCategory(text: string): Category | null {
  const normalized = normalize(text);
  for (const rule of categoryRules) {
    if (rule.terms.some((term) => containsTerm(normalized, term))) return rule.category;
  }
  return null;
}

function stripHindiLocationContext(candidate: string): string {
  const contextPattern = /(?:^|\s)(?:हे|अरे|इधर|उधर)\b|(?:मेरे|हमारे|अपने)\s+(?:घर|मकान|इलाके|क्षेत्र|एरिया|मोहल्ले)\b|(?:घर\s+)?के\s+(?:सामने|पास|नज़दीक|बगल(?:\s+में)?)(?=\s|$)/gu;
  let lastContextEnd = 0;
  for (const match of candidate.matchAll(contextPattern)) {
    lastContextEnd = (match.index ?? 0) + match[0].length;
  }
  return candidate.slice(lastContextEnd).trim();
}

function detectLocation(text: string, language: Language): string {
  const explicitHindi = /(?:^|[\s,])(?:जगह|स्थान|लोकेशन)(?:\s+(?:का नाम|है))?\s*[:：-]?\s*(.+?)(?=\s+है(?:\s|[।.!?,]|$)|[,।.!?]|$)/u.exec(text)?.[1]?.trim();
  const hindiBeforeMein = [...text.matchAll(/([^।.!?]*?)\s+में(?=$|[\s,।.!?])/gu)]
    .map((match) => stripHindiLocationContext(match[1]?.trim() ?? ""))
    .filter(Boolean);
  const kannadaSuffix = /([\p{L}\p{M}\d]+)(?:ದಲ್ಲಿ|ನಲ್ಲಿ|ಯಲ್ಲಿ)(?=$|[,.!?।])/u.exec(text)?.[1]?.trim();
  const transliteratedHindi = /^(.+?)\s+(?:mein|me)\b/i.exec(text)?.[1]?.trim();
  const englishInLocalities = [...text.matchAll(/\bin\s+(?!my\b|our\b|the\b|front\s+of\b|this\b|that\b|a\b|an\b)(.+?)(?=$|\b(?:there is|there are|there was|there were|is|are|was|were|and|but|because|then|near|at|on|opposite|beside|outside)\b|[.!?,;])/gi)]
    .map((match) => match[1]?.trim())
    .filter((candidate): candidate is string => Boolean(candidate));
  const markers = [
    /\b(?:near|at|on|opposite|beside|outside|in front of)\s+(.+?)(?=$|\b(?:and|but|because|there is|it is)\b|[.!?])/i,
    /(?:के पास|के सामने|पर|नज़दीक|नजिक)\s*(.+?)(?=$|[।.!?,;])/u,
    /(?:ಹತ್ತಿರ|ಬಳಿ|ಪಕ್ಕದಲ್ಲಿ|ಮುಂದೆ|ನಲ್ಲಿ|ಅಲ್ಲಿ)\s*(.+?)(?=$|[.!?,;])/u,
    /\b(?:hatra|hattira|alli|near|at)\s+(.+?)(?=$|\b(?:ide| ಇದೆ|and|but)\b|[.!?])/i
  ];
  const candidates = [explicitHindi, ...hindiBeforeMein, kannadaSuffix, ...englishInLocalities, transliteratedHindi, ...markers.map((marker) => marker.exec(text)?.[1]?.trim())].filter(Boolean) as string[];
  const prefixMarkers = [
    /(.+?)\s+\b(?:near|opposite|beside|outside)\b/i,
    /(.+?)\s+(?:के पास|के सामने|में|पर|नज़दीक|नजिक)/u,
    /(.+?)\s+(?:ಹತ್ತಿರ|ಬಳಿ|ಪಕ್ಕದಲ್ಲಿ|ಮುಂದೆ|ನಲ್ಲಿ|ಅಲ್ಲಿ)/u,
    /(.+?)\s+\b(?:hatra|hattira|alli)\b/i
  ];
  const prefixes = prefixMarkers.map((marker) => marker.exec(text)?.[1]?.trim()).filter(Boolean) as string[];
  const nonLocationTerms = categoryRules.flatMap((rule) => rule.terms).map(normalize);
  const generic = /^(there|here|ಇಲ್ಲಿ|ಅಲ್ಲಿ|वहाँ|यहाँ|यहीं|ಹತ್ತಿರ)$/iu;
  const genericContext = /^(?:my|our|the)\s+(?:area|locality|neighbou?rhood|house|home|place|residence)$/i;
  const genericHindi = /^(?:मेरे|हमारे|अपने)?\s*(?:इलाके|क्षेत्र|एरिया|मोहल्ले|समस्या|मसला|समस्या है|मसला है)$/u;
  const genericKannada = /^(?:(?:ನಮ್ಮ|ನಿಮ್ಮ|ನನ್ನ)\s*)?(?:ರಸ್ತೆ|ರಸ್ತೆ ಗುಂಡಿ|ಪ್ರದೇಶ|ಏರಿಯಾ)$/u;
  for (const candidate of [...candidates, ...prefixes]) {
    let cleaned = candidate.replace(/\s+/g, " ").replace(/[.!?,;।]+$/g, "").replace(/\s+है$/u, "").trim();
    // Strip speaker-relative phrases only when they lead into a named locality.
    const contextualPlace = /^(?:(?:my|our|the)\s+)?(?:house|home|place|residence|area|locality|neighbou?rhood)\s*(?:,\s*)?(?:(?:is|located)\s+)?(?:in|at|near)\s+(.+)$/i.exec(cleaned);
    if (contextualPlace?.[1]) cleaned = contextualPlace[1].trim();
    const lower = normalize(cleaned);
    if (cleaned.length < 2 || cleaned.length > 100 || generic.test(cleaned) || genericContext.test(cleaned) || genericHindi.test(cleaned) || genericKannada.test(cleaned)) continue;
    if (nonLocationTerms.some((term) => term && lower.includes(term))) continue;
    return cleaned;
  }
  return "";
}

export function extractComplaint(description: string, language: Language): ExtractedComplaint {
  const normalizedDescription = description.trim().replace(/\s+/g, " ");
  const searchable = normalize(normalizedDescription);
  let urgency: Urgency = "medium";
  if (urgentTerms.some((term) => containsTerm(searchable, term))) urgency = "high";
  else if (lowTerms.some((term) => containsTerm(searchable, term))) urgency = "low";

  return {
    category: detectCategory(normalizedDescription),
    location: detectLocation(normalizedDescription, language),
    urgency,
    description: normalizedDescription
  };
}

export function nextMissingField(category: Category | "" | null, location: string): MissingComplaintField | null {
  if (!category) return "category";
  if (!location.trim()) return "location";
  return null;
}

export function categoryFromAnswer(answer: string): Category | null {
  return detectCategory(answer);
}
