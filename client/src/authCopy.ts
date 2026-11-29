import type { Language } from "@nammafix/shared";
import type { AuthErrorCode } from "./authClient.js";

export interface AuthCopy {
  eyebrow: string;
  title: string;
  intro: string;
  checking: string;
  checkingHint: string;
  username: string;
  usernamePlaceholder: string;
  password: string;
  passwordPlaceholder: string;
  submit: string;
  submitting: string;
  required: string;
  retry: string;
  logout: string;
  loggingOut: string;
  errors: Record<AuthErrorCode, string>;
}

export const authCopy: Record<Language, AuthCopy> = {
  en: {
    eyebrow: "CIVIC REPORTING MADE SIMPLE",
    title: "Evaluator sign in",
    intro: "Sign in to continue to the NammaFix civic reporting demo.",
    checking: "Checking your session…",
    checkingHint: "Your complaint workspace will open after your session is verified.",
    username: "Username",
    usernamePlaceholder: "Enter evaluator username",
    password: "Password",
    passwordPlaceholder: "Enter password",
    submit: "Sign in",
    submitting: "Signing in…",
    required: "Enter both your username and password.",
    retry: "Check session again",
    logout: "Sign out",
    loggingOut: "Signing out…",
    errors: {
      credentials: "The username or password is incorrect.",
      network: "Unable to reach NammaFix. Check your connection and try again.",
      unavailable: "The authentication service is unavailable. Try again shortly.",
      "invalid-response": "NammaFix returned an unexpected authentication response. Try again.",
      logout: "We couldn't sign you out. Please try again."
    }
  },
  hi: {
    eyebrow: "आसान नागरिक रिपोर्टिंग",
    title: "मूल्यांकनकर्ता लॉगिन",
    intro: "NammaFix नागरिक रिपोर्टिंग डेमो जारी रखने के लिए लॉगिन करें।",
    checking: "आपका सत्र जाँचा जा रहा है…",
    checkingHint: "सत्र सत्यापित होने के बाद शिकायत कार्यक्षेत्र खुलेगा।",
    username: "उपयोगकर्ता नाम",
    usernamePlaceholder: "मूल्यांकनकर्ता का उपयोगकर्ता नाम लिखें",
    password: "पासवर्ड",
    passwordPlaceholder: "पासवर्ड लिखें",
    submit: "लॉगिन करें",
    submitting: "लॉगिन हो रहा है…",
    required: "उपयोगकर्ता नाम और पासवर्ड दोनों भरें।",
    retry: "सत्र फिर से जाँचें",
    logout: "लॉगआउट",
    loggingOut: "लॉगआउट हो रहा है…",
    errors: {
      credentials: "उपयोगकर्ता नाम या पासवर्ड गलत है।",
      network: "NammaFix से संपर्क नहीं हो पा रहा। कनेक्शन जाँचकर फिर कोशिश करें।",
      unavailable: "लॉगिन सेवा उपलब्ध नहीं है। थोड़ी देर बाद फिर कोशिश करें।",
      "invalid-response": "NammaFix से लॉगिन का अप्रत्याशित जवाब मिला। फिर कोशिश करें।",
      logout: "लॉगआउट नहीं हो सका। कृपया फिर कोशिश करें।"
    }
  },
  kn: {
    eyebrow: "ಸರಳ ನಾಗರಿಕ ವರದಿ",
    title: "ಮೌಲ್ಯಮಾಪಕರ ಲಾಗಿನ್",
    intro: "NammaFix ನಾಗರಿಕ ವರದಿ ಡೆಮೊ ಮುಂದುವರಿಸಲು ಲಾಗಿನ್ ಮಾಡಿ.",
    checking: "ನಿಮ್ಮ ಸೆಷನ್ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…",
    checkingHint: "ಸೆಷನ್ ಪರಿಶೀಲನೆಯಾದ ನಂತರ ದೂರು ಕಾರ್ಯಕ್ಷೇತ್ರ ತೆರೆಯುತ್ತದೆ.",
    username: "ಬಳಕೆದಾರ ಹೆಸರು",
    usernamePlaceholder: "ಮೌಲ್ಯಮಾಪಕರ ಬಳಕೆದಾರ ಹೆಸರನ್ನು ನಮೂದಿಸಿ",
    password: "ಪಾಸ್‌ವರ್ಡ್",
    passwordPlaceholder: "ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ",
    submit: "ಲಾಗಿನ್ ಮಾಡಿ",
    submitting: "ಲಾಗಿನ್ ಆಗುತ್ತಿದೆ…",
    required: "ಬಳಕೆದಾರ ಹೆಸರು ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ಎರಡನ್ನೂ ನಮೂದಿಸಿ.",
    retry: "ಸೆಷನ್ ಮತ್ತೆ ಪರಿಶೀಲಿಸಿ",
    logout: "ಲಾಗ್‌ಔಟ್",
    loggingOut: "ಲಾಗ್‌ಔಟ್ ಆಗುತ್ತಿದೆ…",
    errors: {
      credentials: "ಬಳಕೆದಾರ ಹೆಸರು ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ತಪ್ಪಾಗಿದೆ.",
      network: "NammaFix ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
      unavailable: "ಲಾಗಿನ್ ಸೇವೆ ಲಭ್ಯವಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
      "invalid-response": "NammaFix ನಿಂದ ಅನಿರೀಕ್ಷಿತ ಲಾಗಿನ್ ಪ್ರತಿಕ್ರಿಯೆ ಬಂದಿದೆ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
      logout: "ಲಾಗ್‌ಔಟ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
    }
  },
  mr: {
    eyebrow: "सोपे नागरी अहवाल",
    title: "मूल्यांकनकर्ता लॉगिन",
    intro: "NammaFix नागरी तक्रार डेमो सुरू ठेवण्यासाठी लॉगिन करा.",
    checking: "तुमचे सत्र तपासत आहोत…",
    checkingHint: "सत्राची पडताळणी झाल्यावर तक्रार कार्यक्षेत्र उघडेल.",
    username: "वापरकर्ता नाव",
    usernamePlaceholder: "मूल्यांकनकर्त्याचे वापरकर्ता नाव टाका",
    password: "पासवर्ड",
    passwordPlaceholder: "पासवर्ड टाका",
    submit: "लॉगिन करा",
    submitting: "लॉगिन होत आहे…",
    required: "वापरकर्ता नाव आणि पासवर्ड दोन्ही भरा.",
    retry: "सत्र पुन्हा तपासा",
    logout: "लॉगआउट",
    loggingOut: "लॉगआउट होत आहे…",
    errors: {
      credentials: "वापरकर्ता नाव किंवा पासवर्ड चुकीचा आहे.",
      network: "NammaFix शी संपर्क होऊ शकला नाही. कनेक्शन तपासून पुन्हा प्रयत्न करा.",
      unavailable: "लॉगिन सेवा उपलब्ध नाही. थोड्या वेळाने पुन्हा प्रयत्न करा.",
      "invalid-response": "NammaFix कडून अनपेक्षित लॉगिन प्रतिसाद मिळाला. पुन्हा प्रयत्न करा.",
      logout: "लॉगआउट करता आले नाही. कृपया पुन्हा प्रयत्न करा."
    }
  }
};
