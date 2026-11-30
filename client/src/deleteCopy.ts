import type { Language } from "@nammafix/shared";

export interface ComplaintDeleteCopy {
  button: string;
  loading: string;
  dialogTitle: string;
  dialogDescription: string;
  referenceLabel: string;
  cancel: string;
  confirm: string;
  success: string;
  error: string;
}

export const deleteCopy: Record<Language, ComplaintDeleteCopy> = {
  en: {
    button: "Delete",
    loading: "Deleting…",
    dialogTitle: "Delete this complaint?",
    dialogDescription: "This permanently deletes the complaint for everyone using the shared evaluator demo account. This action cannot be undone.",
    referenceLabel: "Complaint reference ID",
    cancel: "Cancel",
    confirm: "Delete permanently",
    success: "Complaint deleted from the shared demo database.",
    error: "The complaint could not be deleted and remains in the list. Check your connection and try again."
  },
  hi: {
    button: "हटाएँ",
    loading: "हटाया जा रहा है…",
    dialogTitle: "यह शिकायत हटाएँ?",
    dialogDescription: "यह शिकायत साझा मूल्यांकन डेमो खाते का उपयोग करने वाले सभी लोगों के लिए स्थायी रूप से हट जाएगी। यह कार्रवाई वापस नहीं की जा सकती।",
    referenceLabel: "शिकायत संदर्भ आईडी",
    cancel: "रद्द करें",
    confirm: "स्थायी रूप से हटाएँ",
    success: "शिकायत साझा डेमो डेटाबेस से हटा दी गई।",
    error: "शिकायत हटाई नहीं जा सकी और सूची में बनी हुई है। कनेक्शन जाँचें और फिर कोशिश करें।"
  },
  kn: {
    button: "ಅಳಿಸಿ",
    loading: "ಅಳಿಸಲಾಗುತ್ತಿದೆ…",
    dialogTitle: "ಈ ದೂರನ್ನು ಅಳಿಸಬೇಕೇ?",
    dialogDescription: "ಈ ಹಂಚಿಕೆಯ ಮೌಲ್ಯಮಾಪಕ ಡೆಮೋ ಖಾತೆಯನ್ನು ಬಳಸುವ ಎಲ್ಲರಿಗೂ ಈ ದೂರು ಶಾಶ್ವತವಾಗಿ ಅಳಿಸಲಾಗುತ್ತದೆ. ಈ ಕ್ರಮವನ್ನು ಹಿಂತಿರುಗಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ.",
    referenceLabel: "ದೂರು ಉಲ್ಲೇಖ ID",
    cancel: "ರದ್ದುಮಾಡಿ",
    confirm: "ಶಾಶ್ವತವಾಗಿ ಅಳಿಸಿ",
    success: "ಹಂಚಿಕೆಯ ಡೆಮೋ ಡೇಟಾಬೇಸ್‌ನಿಂದ ದೂರನ್ನು ಅಳಿಸಲಾಗಿದೆ.",
    error: "ದೂರನ್ನು ಅಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ; ಅದು ಪಟ್ಟಿಯಲ್ಲೇ ಇದೆ. ಸಂಪರ್ಕವನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
  },
  mr: {
    button: "हटवा",
    loading: "हटवत आहे…",
    dialogTitle: "ही तक्रार हटवायची?",
    dialogDescription: "सामायिक मूल्यांकन डेमो खाते वापरणाऱ्या सर्वांसाठी ही तक्रार कायमची हटवली जाईल. ही कृती पूर्ववत करता येणार नाही.",
    referenceLabel: "तक्रार संदर्भ आयडी",
    cancel: "रद्द करा",
    confirm: "कायमची हटवा",
    success: "सामायिक डेमो डेटाबेसमधून तक्रार हटवली.",
    error: "तक्रार हटवता आली नाही आणि ती यादीतच आहे. कनेक्शन तपासून पुन्हा प्रयत्न करा."
  }
};
