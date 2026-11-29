import type { Language } from "@nammafix/shared";

export interface HistoryCopy {
  title: string;
  explanation: string;
  loading: string;
  loaded: string;
  loadError: string;
  retry: string;
  empty: string;
  details: string;
  status: string;
  created: string;
  anotherIssue: string;
  edit: string;
}

export const historyCopy: Record<Language, HistoryCopy> = {
  en: {
    title: "Complaint history",
    explanation: "These prototype reports are saved in the NammaFix demo database. They have not been submitted to government authorities.",
    loading: "Loading complaint history…",
    loaded: "Complaint history loaded.",
    loadError: "We couldn't load complaint history. Check your connection and try again.",
    retry: "Retry loading history",
    empty: "No complaints are available in the demo database yet.",
    details: "View details",
    status: "Saved in NammaFix demo",
    created: "Created",
    anotherIssue: "Report another issue",
    edit: "Edit"
  },
  hi: {
    title: "शिकायत इतिहास",
    explanation: "ये प्रोटोटाइप रिपोर्ट NammaFix डेमो डेटाबेस में सहेजी गई हैं। इन्हें सरकारी विभागों को जमा नहीं किया गया है।",
    loading: "शिकायत इतिहास लोड हो रहा है…",
    loaded: "शिकायत इतिहास लोड हो गया।",
    loadError: "शिकायत इतिहास लोड नहीं हो सका। कनेक्शन जाँचकर फिर कोशिश करें।",
    retry: "इतिहास फिर से लोड करें",
    empty: "डेमो डेटाबेस में अभी कोई शिकायत उपलब्ध नहीं है।",
    details: "विवरण देखें",
    status: "NammaFix डेमो में सहेजी गई",
    created: "बनाई गई",
    anotherIssue: "एक और समस्या दर्ज करें",
    edit: "संपादित करें"
  },
  kn: {
    title: "ದೂರುಗಳ ಇತಿಹಾಸ",
    explanation: "ಈ ಮಾದರಿ ವರದಿಗಳನ್ನು NammaFix ಡೆಮೊ ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ. ಅವುಗಳನ್ನು ಸರ್ಕಾರಿ ಇಲಾಖೆಗೆ ಸಲ್ಲಿಸಲಾಗಿಲ್ಲ.",
    loading: "ದೂರುಗಳ ಇತಿಹಾಸ ಲೋಡ್ ಆಗುತ್ತಿದೆ…",
    loaded: "ದೂರುಗಳ ಇತಿಹಾಸ ಲೋಡ್ ಆಗಿದೆ.",
    loadError: "ದೂರುಗಳ ಇತಿಹಾಸ ಲೋಡ್ ಆಗಲಿಲ್ಲ. ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    retry: "ಇತಿಹಾಸವನ್ನು ಮತ್ತೆ ಲೋಡ್ ಮಾಡಿ",
    empty: "ಡೆಮೊ ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಇನ್ನೂ ಯಾವುದೇ ದೂರುಗಳಿಲ್ಲ.",
    details: "ವಿವರಗಳನ್ನು ನೋಡಿ",
    status: "NammaFix ಡೆಮೊದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ",
    created: "ರಚಿಸಲಾಗಿದೆ",
    anotherIssue: "ಮತ್ತೊಂದು ಸಮಸ್ಯೆಯನ್ನು ವರದಿ ಮಾಡಿ",
    edit: "ತಿದ್ದುಪಡಿ ಮಾಡಿ"
  },
  mr: {
    title: "तक्रार इतिहास",
    explanation: "या नमुना तक्रारी NammaFix डेमो डेटाबेसमध्ये जतन केल्या आहेत. त्या सरकारी विभागांकडे सादर केलेल्या नाहीत.",
    loading: "तक्रार इतिहास लोड होत आहे…",
    loaded: "तक्रार इतिहास लोड झाला.",
    loadError: "तक्रार इतिहास लोड करता आला नाही. कनेक्शन तपासून पुन्हा प्रयत्न करा.",
    retry: "इतिहास पुन्हा लोड करा",
    empty: "डेमो डेटाबेसमध्ये अद्याप कोणतीही तक्रार उपलब्ध नाही.",
    details: "तपशील पहा",
    status: "NammaFix डेमोमध्ये जतन",
    created: "तयार केले",
    anotherIssue: "दुसरी समस्या नोंदवा",
    edit: "संपादित करा"
  }
};
