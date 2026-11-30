import type { Category, ExtractedComplaint, Language, MissingComplaintField, Urgency } from "./types.js";

type Rule = { category: Category; terms: string[] };

const categoryRules: Rule[] = [
  {
    category: "garbage",
    terms: [
      "garbage", "trash", "rubbish", "waste", "litter", "dumped waste", "कचरा", "कचरे", "कूड़ा", "कूड़े", "कूड़ा कचरा", "कूड़ा जमा",
      "ಕಸ", "ಕಸದ", "ತ್ಯಾಜ್ಯ", "ಕಸ ತುಂಬಿದೆ", "ಕಸ ಜಮೆಯಾಗಿದೆ", "कचऱ्याचा", "कचऱ्याचे", "कचऱ्याची", "कचरा साचला", "कचरा जमा", "घाण",
      "kachra", "kasa", "kasa tumbide", "kasada", "kachara", "kachra jama", "kasa jamavagide"
    ]
  },
  {
    category: "water",
    terms: [
      "water supply", "water problem", "water shortage", "no water", "water", "पानी की कमी", "पानी नहीं", "पानी की समस्या",
      "जलापूर्ति", "पानी", "नल का पानी", "ನೀರಿನ ಪೂರೈಕೆ", "ನೀರು ಸರಬರಾಜು", "ನೀರಿನ ಸಮಸ್ಯೆ", "ನೀರು ಬರುತ್ತಿಲ್ಲ", "ನೀರಿಲ್ಲ", "ನೀರು", "ನೀರಿನ",
      "पाणीपुरवठा", "पाणी पुरवठा", "पाणीपुरवठा बंद", "पाणी नाही", "पाण्याची टंचाई", "पाण्याची समस्या", "पाणी", "neeru", "neerina", "pani", "paani", "pani nahi", "neeru illa"
    ]
  },
  {
    category: "streetlight",
    terms: [
      "streetlight", "streetlights", "street light", "street lights", "street lamp", "lamp post", "lamp posts",
      "स्ट्रीट लाइट", "स्ट्रीटलाइट", "सड़क की बत्ती", "सड़क की लाइट", "स्ट्रीट लाइट बंद", "ಬೀದಿ ದೀಪ", "ಬೀದಿ ದೀಪಗಳು", "ರಸ್ತೆ ದೀಪ", "ಬೀದಿ ದೀಪ ಕೆಲಸ ಮಾಡುತ್ತಿಲ್ಲ",
      "रस्त्यावरील दिवा", "रस्त्यावरील दिवे", "रस्त्याचा दिवा", "पथदिवा", "पथदिवे", "पथदिवा बंद", "street light", "beedi deepa", "patha deepa"
    ]
  },
  {
    category: "drainage",
    terms: [
      "drainage", "drains", "drain", "sewage", "sewer", "sewers", "gutter", "gutters", "blocked drain",
      "नाली", "नालियां", "नाले", "नाली जाम", "गटर", "सीवर", "जलनिकासी", "ಚರಂಡಿ", "ಚರಂಡಿಗಳು", "ಚರಂಡಿ ಮುಚ್ಚಿದೆ", "ಗಟಾರ", "ಒಳಚರಂಡಿ",
      "ಕಾಲುವೆ", "गटार", "गटारे", "गटार तुंबले", "निचरा", "सांडपाणी", "नाला", "nali", "naali", "nali jam", "gutter", "gatar", "charandi", "charandi muchide"
    ]
  },
  {
    category: "pothole",
    terms: [
      "pothole", "potholes", "pot hole", "pot holes", "path hole", "path holes", "road hole", "road holes", "crater",
      "गड्ढा", "गड्ढे", "गड्ढों", "खड्डा", "खड्डे", "खड्डों", "खड्ड्याचा", "खड्ड्यांमध्ये", "रस्त्यावर खड्डे",
      "ಗುಂಡಿ", "ಗುಂಡಿಗಳು", "ಗುಂಡಿಗಳ", "ರಸ್ತೆ ಗುಂಡಿ", "ರಸ್ತೆ ಗುಂಡಿಗಳು", "ಹೊಂಡ", "ಹೊಂಡಗಳು", "ಪಾಟ್ ಹೋಲ್", "ಪಾಟ್ ಹೋಲ್ಸ್", "ಪಾಟ್‌ಹೋಲ್", "ಪಾಟ್‌ಹೋಲ್ಸ್", "पॉटहोल",
      "gundi", "gundigalu", "gadde", "gaddhe", "khadda", "khadde", "khaddhe", "pot hole"
    ]
  },
  {
    category: "road_damage",
    terms: [
      "road damage", "damaged road", "broken road", "road is damaged", "roads are damaged", "bad road", "road is broken",
      "सड़क खराब", "खराब सड़क", "सड़क टूटी", "टूटी सड़क", "रास्ता खराब", "रस्ता खराब", "रस्ता तुटला", "खराब रस्ता",
      "ರಸ್ತೆ ಹಾಳಾಗಿದೆ", "ರಸ್ತೆ ಹಾಳು", "ಕೆಟ್ಟ ರಸ್ತೆ", "ರಸ್ತೆ ಒಡೆದಿದೆ", "raste haalagide", "rastha haalagide"
    ]
  }
];

const urgentTerms = ["dangerous", "urgent", "emergency", "accident", "injury", "ಅಪಾಯ", "ತುರ್ತು", "ಅಪಘಾತ", "खतरनाक", "तत्काल", "आपातकाल", "दुर्घटना", "bahala apaya"];
const lowTerms = ["minor", "not urgent", "कम", "छोटी समस्या", "ಕಡಿಮೆ", "ಸಣ್ಣ ಸಮಸ್ಯೆ"];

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

function matchingCategories(text: string): Category[] {
  const normalized = normalize(text);
  return categoryRules
    .filter((rule) => rule.terms.some((term) => containsTerm(normalized, term)))
    .map((rule) => rule.category);
}

function detectCategory(text: string): Category | null {
  const matches = matchingCategories(text);
  return matches.length === 1 ? matches[0]! : null;
}

type LocationCandidate = { value: string; side: "before" | "after" | "exact" };

const contextTerms = categoryRules.flatMap((rule) => rule.terms).sort((left, right) => right.length - left.length);

function cutAtComplaintText(value: string): string {
  const stops = [
    /\b(?:there is|there are|it is|it was|which is|and|but|because|with|has|have|is|are|was|were|then)\b/i,
    /(?:^|\s)(?:है|हैं|था|थे|और|लेकिन|क्योंकि)(?=\s|$)/u,
    /(?:^|\s)(?:आहे|आहेत|होते|आणि|पण|कारण)(?=\s|$)/u,
    /(?:^|\s)(?:ಇದೆ|ಇವೆ|ಆಗಿದೆ|ಮತ್ತು|ಆದರೆ|ಹಾಗೂ)(?=\s|$)/u,
    /\b(?:hai|hain|tha|the|ide|ide|agide|mattu|aur|lekin)\b/i
  ];
  let end = value.length;
  for (const stop of stops) {
    const index = stop.exec(value)?.index;
    if (index !== undefined && index < end) end = index;
  }
  return value.slice(0, end).trim();
}

function cutAtIssueWord(value: string): string {
  const lower = value.toLocaleLowerCase().normalize("NFC");
  let end = value.length;
  for (const term of contextTerms) {
    const index = lower.indexOf(normalize(term));
    if (index > 0 && index < end) end = index;
    else if (index === 0) return "";
  }
  return value.slice(0, end).trim();
}

function keepTextAfterLastIssueWord(value: string): string {
  const lower = value.toLocaleLowerCase().normalize("NFC");
  let lastEnd = -1;
  for (const term of contextTerms) {
    const normalizedTerm = normalize(term);
    let from = 0;
    while (true) {
      const index = lower.indexOf(normalizedTerm, from);
      if (index < 0) break;
      lastEnd = Math.max(lastEnd, index + normalizedTerm.length);
      from = index + normalizedTerm.length;
    }
  }
  return lastEnd < 0 ? value : value.slice(lastEnd).trim();
}

function stripSpeakerContext(value: string): string {
  let cleaned = value.trim();
  const contextPatterns = [
    /^(?:(?:hey|hi|there|my|our|the)\s+)*(?:area|locality|neighbou?rhood|house|home|place|residence|pg|hostel|apartment)(?:\s+(?:is|located))?\s+(?:in|at|near)\s+/i,
    /^(?:(?:हे|अरे|इधर|उधर)\s+)*(?:(?:मेरे|मेरा|मेरी|हमारे|हमारा|हमारी|अपने|अपना|अपनी)\s+)?(?:घर|मकान|इलाके|इलाका|क्षेत्र|एरिया|मोहल्ले|मोहल्ला)(?:\s+घर)?(?:\s+के\s+(?:सामने|पास|नज़दीक|निकट|बगल(?:\s+में)?))?\s*/u,
    /^(?:(?:माझ्या|माझे|माझा|आमच्या|आमचे|आपल्या)\s+)?(?:घरी|घर|परिसर|भाग|भागात|परिसरात|जवळ)\s*/u,
    /^(?:(?:ನಮ್ಮ|ನಿಮ್ಮ|ನನ್ನ)\s*)?(?:ಮನೆ|ಮನೆಯ|ಪ್ರದೇಶ|ಏರಿಯಾ|ರಸ್ತೆ)(?:\s+(?:ಹತ್ತಿರ|ಬಳಿ|ಪಕ್ಕದಲ್ಲಿ))?\s*/u,
    /^(?:(?:mere|mera|meri|hamare|hamara|apne|apna|namma|nanna)\s+)?(?:ghar|makaan|area|mane|mane hatra|pradesha)\s*/i
  ];
  for (const pattern of contextPatterns) cleaned = cleaned.replace(pattern, "").trim();
  return cleaned;
}

function isGenericLocation(value: string): boolean {
  const normalized = normalize(value);
  return /^(?:there|here|my|our|the)?\s*(?:area|locality|neighbou?rhood|house|home|place|residence|pg|hostel|apartment)$/i.test(normalized) ||
    /^(?:(?:मेरे|मेरा|मेरी|हमारे|हमारा|हमारी|अपने|अपना|अपनी)\s+)?(?:घर|मकान|इलाके|इलाका|क्षेत्र|एरिया|मोहल्ले|मोहल्ला|परिसर|भाग|समस्या|मसला|सड़क|सड़क पर|रास्ता|रोड|खड़े|बहुत सारे)$/u.test(value.trim()) ||
    /^(?:(?:ಮನೆ|ಮನೆಯ|ಪ್ರದೇಶ|ಏರಿಯಾ|ರಸ್ತೆ)(?:\s+(?:ಹತ್ತಿರ|ಬಳಿ))?|(?:ನಮ್ಮ|ನಿಮ್ಮ|ನನ್ನ)\s+(?:ಮನೆ|ರಸ್ತೆ|ಪ್ರದೇಶ|ಏರಿಯಾ))$/u.test(value.trim()) ||
    /^(?:(?:माझ्या|माझे|माझा|आमच्या|आमचे|आपल्या)\s+)?(?:घरी|घर|परिसर|भाग|जवळ)$/u.test(value.trim()) ||
    /^(?:(?:mere|mera|meri|hamare|hamara|apne|namma|nanna)\s+)?(?:ghar|makaan|area|mane|pradesha)$/i.test(normalized);
}

function cleanLocationCandidate(candidate: LocationCandidate): string {
  let value = candidate.value.replace(/^[\s,;:–—-]+|[\s,;:–—-]+$/g, "").replace(/\s+/g, " ").trim();
  value = candidate.side === "before" || candidate.side === "exact" ? keepTextAfterLastIssueWord(value) : cutAtComplaintText(value);
  if (candidate.side === "after") value = cutAtIssueWord(value);
  value = stripSpeakerContext(value)
    .replace(/^(?:बहुत\s+सारे|कई|कुछ)\s+/u, "")
    .replace(/^(?:near|at|in|around|opposite|beside|outside|के पास|के सामने|हत्तिर|ಹತ್ತಿರ|ಬಳಿ|मध्ये|में)\s+/iu, "")
    .replace(/^(?:there\s+is|there\s+are|it\s+is|it\s+was)\s+(?:a\s+|an\s+|the\s+)?/i, "")
    .replace(/^(?:ये|यह|इस|वहाँ|ಇಲ್ಲಿ|ಅಲ್ಲಿ|ಇದು)\s+/u, "")
    .replace(/\s+(?:में|मध्ये|मध्‍ये|ನಲ್ಲಿ|ದಲ್ಲಿ|ಯಲ್ಲಿ)\s+.*$/u, "")
    .replace(/\s+(?:में|मध्ये|मध्‍ये|ನಲ್ಲಿ|ದಲ್ಲಿ|ಯಲ್ಲಿ|पर|ಜವಳि|जवळ|पास)$/u, "")
    .replace(/[.!?,;:।]+$/g, "")
    .trim();
  if (value.length < 2 || value.length > 100 || isGenericLocation(value)) return "";

  const normalized = normalize(value);
  if (contextTerms.some((term) => normalized.includes(normalize(term)))) return "";
  if (/^(?:is|are|was|were|there|here|near|at|on|in|ke|mein|me|hai|hain|ide|alli)$/i.test(normalized)) return "";
  return value;
}

function detectLocation(text: string, _language: Language): string {
  const candidates: LocationCandidate[] = [];
  const collect = (pattern: RegExp, side: LocationCandidate["side"], group = 1) => {
    for (const match of text.matchAll(pattern)) {
      const value = match[group]?.trim();
      if (value) candidates.push({ value, side });
    }
  };

  collect(/(?:^|[\s,])(?:place|location|area|जगह|स्थान|लोकेशन|ठिकाण|ठिकाणी|ಸ್ಥಳ|ಜಾಗ)\s*(?:का नाम|ಹೆಸರು|है|आहे|ಇದೆ)?\s*[:：-]?\s*([^,;.!?।]+?)(?=\s+(?:and|but|because|और|लेकिन|आणि|पण|ಮತ್ತು|ಆದರೆ)\s+|[,;.!?।]|$)/giu, "after");
  collect(/\b(?:in|at|near|on|opposite|beside|outside|around)\s+(?!front\s+of\b)([^,;.!?।]+?)(?=\s+(?:and|but|because|और|लेकिन|आणि|पण|ಮತ್ತು|ಆದರೆ)\s+|[,;.!?।]|$)/giu, "after");
  collect(/(?:के पास|के सामने|के निकट|नज़दीक|नजिक|में|मध्ये|मध्‍ये|जवळ|च्या जवळ)\s*([^,;.!?।]+?)(?=\s+(?:और|लेकिन|आणि|पण|ಮತ್ತು|ಆದರೆ)\s+|[,;.!?।]|$)/gu, "after");
  collect(/(?:ಹತ್ತಿರ|ಬಳಿ|ಪಕ್ಕದಲ್ಲಿ|ಮುಂದೆ|ನಲ್ಲಿ|ಅಲ್ಲಿ)\s*([^,;.!?।]+?)(?=\s+(?:ಮತ್ತು|ಆದರೆ)\s+|[,;.!?।]|$)/gu, "after");
  collect(/\b(?:hatra|hattira|alli|ke paas|ke samne|mein|me)\s+([^,;.!?।]+?)(?=\s+(?:and|but|aur|lekin)\s+|[,;.!?।]|$)/giu, "after");

  collect(/([^,;.!?।]+?)\s+(?:में|मध्ये|मध्‍ये|ठिकाणी|ಜವಳि|जवळ)(?=$|[\s,;.!?।])/gu, "before");
  collect(/([^,;.!?।]+?)\s+(?:के पास|के सामने|के निकट|नज़दीक|नजिक)(?=$|[\s,;.!?।])/gu, "before");
  collect(/([^,;.!?।]+?)\s+(?:ಹತ್ತಿರ|ಬಳಿ|ಪಕ್ಕದಲ್ಲಿ|ಮುಂದೆ)(?=$|[\s,;.!?।])/gu, "before");
  collect(/\b(.+?)\s+(?:hatra|hattira|alli|ke paas|ke samne|mein|me)\b/giu, "before");
  collect(/(?:^|[\s,])((?:[\p{L}\p{M}\d]+\s+){0,3}[\p{L}\p{M}\d]+?)(?:ದಲ್ಲಿ|ನಲ್ಲಿ|ಯಲ್ಲಿ)(?=$|[\s,;.!?।])/gu, "exact");
  // Devanagari Marathi/Hindi postpositions are already captured by the "before" cue rules above.
  // Only Kannada commonly attaches the location suffix directly to the locality token.

  const unique = new Map<string, string>();
  for (const candidate of candidates) {
    const cleaned = cleanLocationCandidate(candidate);
    if (!cleaned) continue;
    unique.set(normalize(cleaned), cleaned);
  }
  return unique.size === 1 ? [...unique.values()][0]! : "";
}

function isNegatedUrgency(text: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const latin = /^[a-z ]+$/i.test(term);
  const boundary = latin ? "\\b" : "";
  return new RegExp(`(?:${boundary}(?:not|no|never|isn['’]t|is not)\\s+(?:an?\\s+)?${escaped}${boundary})`, latin ? "i" : "iu").test(text);
}

export function extractComplaint(description: string, language: Language): ExtractedComplaint {
  const normalizedDescription = description.trim().replace(/\s+/g, " ");
  const searchable = normalize(normalizedDescription);
  const urgency: Urgency = urgentTerms.some((term) => containsTerm(searchable, term) && !isNegatedUrgency(searchable, term))
    ? "high"
    : lowTerms.some((term) => containsTerm(searchable, term)) ? "low" : "medium";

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
