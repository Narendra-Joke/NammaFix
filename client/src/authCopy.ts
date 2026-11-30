import type { Language } from "@nammafix/shared";
import type { AuthErrorCode } from "./authClient.js";

export interface AuthCopy {
  eyebrow: string; title: string; intro: string; checking: string; checkingHint: string;
  username: string; usernamePlaceholder: string; password: string; passwordPlaceholder: string;
  confirmPassword: string; confirmPasswordPlaceholder: string; passwordHint: string;
  submit: string; submitting: string; registerSubmit: string; registering: string;
  required: string; passwordMismatch: string; registered: string; signInPrompt: string; signUpPrompt: string;
  retry: string; logout: string; loggingOut: string; signedInAs: string; errors: Record<AuthErrorCode, string>;
}

export const authCopy: Record<Language, AuthCopy> = {
  en: {
    eyebrow: "CIVIC REPORTING MADE SIMPLE", title: "Sign in to NammaFix",
    intro: "Sign in to continue to your NammaFix complaint workspace.", checking: "Checking your session…",
    checkingHint: "Your complaint workspace will open after your session is verified.",
    username: "Username", usernamePlaceholder: "Choose a username", password: "Password",
    passwordPlaceholder: "Enter your password", confirmPassword: "Confirm password",
    confirmPasswordPlaceholder: "Enter your password again", passwordHint: "Use at least 4 characters.",
    submit: "Sign in", submitting: "Signing in…", registerSubmit: "Create account", registering: "Creating account…", signedInAs: "Signed in as",
    required: "Complete all required fields.", passwordMismatch: "The passwords do not match.",
    registered: "Account created. You can now sign in.", signInPrompt: "Already have an account? Sign in",
    signUpPrompt: "New to NammaFix? Create an account", retry: "Check session again", logout: "Sign out", loggingOut: "Signing out…",
    errors: { credentials: "The username or password is incorrect.", network: "Unable to reach NammaFix. Check your connection and try again.", unavailable: "The authentication service is unavailable. Try again shortly.", "invalid-response": "NammaFix returned an unexpected authentication response. Try again.", logout: "We couldn't sign you out. Please try again.", "username-taken": "That username is already taken.", "rate-limited": "Too many attempts. Please wait before trying again.", registration: "Registration details are invalid. Use a 3–30 character username and a password of at least 4 characters." }
  },
  hi: {
    eyebrow: "आसान नागरिक रिपोर्टिंग", title: "NammaFix में साइन इन करें",
    intro: "अपने NammaFix शिकायत कार्यक्षेत्र में जाने के लिए साइन इन करें।", checking: "आपका सत्र जाँचा जा रहा है…",
    checkingHint: "सत्र सत्यापित होने के बाद शिकायत कार्यक्षेत्र खुलेगा।", username: "उपयोगकर्ता नाम",
    usernamePlaceholder: "उपयोगकर्ता नाम चुनें", password: "पासवर्ड", passwordPlaceholder: "अपना पासवर्ड दर्ज करें",
    confirmPassword: "पासवर्ड की पुष्टि करें", confirmPasswordPlaceholder: "पासवर्ड फिर से दर्ज करें", passwordHint: "कम से कम 4 अक्षर उपयोग करें।",
    submit: "साइन इन करें", submitting: "साइन इन हो रहा है…", registerSubmit: "खाता बनाएँ", registering: "खाता बनाया जा रहा है…", signedInAs: "साइन इन हैं",
    required: "सभी आवश्यक फ़ील्ड भरें।", passwordMismatch: "दोनों पासवर्ड मेल नहीं खाते।",
    registered: "खाता बन गया। अब आप साइन इन कर सकते हैं।", signInPrompt: "पहले से खाता है? साइन इन करें",
    signUpPrompt: "NammaFix पर नए हैं? खाता बनाएँ", retry: "सत्र फिर जाँचें", logout: "साइन आउट", loggingOut: "साइन आउट हो रहा है…",
    errors: { credentials: "उपयोगकर्ता नाम या पासवर्ड गलत है।", network: "NammaFix से संपर्क नहीं हो सका। कनेक्शन जाँचकर फिर प्रयास करें।", unavailable: "प्रमाणीकरण सेवा उपलब्ध नहीं है। थोड़ी देर बाद प्रयास करें।", "invalid-response": "NammaFix से अनपेक्षित प्रमाणीकरण उत्तर मिला। फिर प्रयास करें।", logout: "साइन आउट नहीं हो सका। कृपया फिर प्रयास करें।", "username-taken": "यह उपयोगकर्ता नाम पहले से लिया गया है।", "rate-limited": "बहुत अधिक प्रयास हुए। कृपया थोड़ी देर बाद प्रयास करें।", registration: "पंजीकरण विवरण अमान्य हैं। 3–30 अक्षरों का उपयोगकर्ता नाम और कम से कम 12 अक्षरों का पासवर्ड दें।" }
  },
  kn: {
    eyebrow: "ಸರಳ ನಾಗರಿಕ ವರದಿ", title: "NammaFix ಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ",
    intro: "ನಿಮ್ಮ NammaFix ದೂರು ಕಾರ್ಯಕ್ಷೇತ್ರಕ್ಕೆ ಮುಂದುವರಿಯಲು ಸೈನ್ ಇನ್ ಮಾಡಿ.", checking: "ನಿಮ್ಮ ಸೆಷನ್ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…",
    checkingHint: "ಸೆಷನ್ ಪರಿಶೀಲನೆಯಾದ ನಂತರ ದೂರು ಕಾರ್ಯಕ್ಷೇತ್ರ ತೆರೆಯುತ್ತದೆ.", username: "ಬಳಕೆದಾರ ಹೆಸರು",
    usernamePlaceholder: "ಬಳಕೆದಾರ ಹೆಸರನ್ನು ಆಯ್ಕೆಮಾಡಿ", password: "ಪಾಸ್‌ವರ್ಡ್", passwordPlaceholder: "ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ",
    confirmPassword: "ಪಾಸ್‌ವರ್ಡ್ ದೃಢೀಕರಿಸಿ", confirmPasswordPlaceholder: "ಪಾಸ್‌ವರ್ಡ್ ಮತ್ತೆ ನಮೂದಿಸಿ", passwordHint: "ಕನಿಷ್ಠ 4 ಅಕ್ಷರಗಳನ್ನು ಬಳಸಿ.",
    submit: "ಸೈನ್ ಇನ್", submitting: "ಸೈನ್ ಇನ್ ಆಗುತ್ತಿದೆ…", registerSubmit: "ಖಾತೆ ರಚಿಸಿ", registering: "ಖಾತೆ ರಚಿಸಲಾಗುತ್ತಿದೆ…", signedInAs: "ಸೈನ್ ಇನ್ ಆಗಿರುವವರು",
    required: "ಅಗತ್ಯವಿರುವ ಎಲ್ಲಾ ವಿವರಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿ.", passwordMismatch: "ಎರಡೂ ಪಾಸ್‌ವರ್ಡ್‌ಗಳು ಹೊಂದಿಕೆಯಾಗುವುದಿಲ್ಲ.",
    registered: "ಖಾತೆ ರಚಿಸಲಾಗಿದೆ. ಈಗ ಸೈನ್ ಇನ್ ಮಾಡಬಹುದು.", signInPrompt: "ಈಗಾಗಲೇ ಖಾತೆಯಿದೆಯೇ? ಸೈನ್ ಇನ್ ಮಾಡಿ",
    signUpPrompt: "NammaFix ಗೆ ಹೊಸಬರೇ? ಖಾತೆ ರಚಿಸಿ", retry: "ಸೆಷನ್ ಮತ್ತೆ ಪರಿಶೀಲಿಸಿ", logout: "ಸೈನ್ ಔಟ್", loggingOut: "ಸೈನ್ ಔಟ್ ಆಗುತ್ತಿದೆ…",
    errors: { credentials: "ಬಳಕೆದಾರ ಹೆಸರು ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ತಪ್ಪಾಗಿದೆ.", network: "NammaFix ಅನ್ನು ಸಂಪರ್ಕಿಸಲಾಗಲಿಲ್ಲ. ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.", unavailable: "ದೃಢೀಕರಣ ಸೇವೆ ಲಭ್ಯವಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಪ್ರಯತ್ನಿಸಿ.", "invalid-response": "NammaFix ನಿಂದ ಅನಿರೀಕ್ಷಿತ ದೃಢೀಕರಣ ಪ್ರತಿಕ್ರಿಯೆ ಬಂದಿದೆ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.", logout: "ಸೈನ್ ಔಟ್ ಆಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.", "username-taken": "ಈ ಬಳಕೆದಾರ ಹೆಸರನ್ನು ಈಗಾಗಲೇ ಬಳಸಲಾಗಿದೆ.", "rate-limited": "ಹಲವು ಪ್ರಯತ್ನಗಳಾಗಿವೆ. ಸ್ವಲ್ಪ ಕಾಯ್ದು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.", registration: "ನೋಂದಣಿ ವಿವರಗಳು ಅಮಾನ್ಯವಾಗಿವೆ. 3–30 ಅಕ್ಷರಗಳ ಬಳಕೆದಾರ ಹೆಸರು ಮತ್ತು ಕನಿಷ್ಠ 12 ಅಕ್ಷರಗಳ ಪಾಸ್‌ವರ್ಡ್ ಬಳಸಿ." }
  },
  mr: {
    eyebrow: "सोपी नागरिक तक्रार नोंदणी", title: "NammaFix मध्ये साइन इन करा",
    intro: "तुमच्या NammaFix तक्रार कार्यक्षेत्रात जाण्यासाठी साइन इन करा.", checking: "तुमचे सत्र तपासत आहोत…",
    checkingHint: "सत्राची पडताळणी झाल्यावर तक्रार कार्यक्षेत्र उघडेल.", username: "वापरकर्ता नाव",
    usernamePlaceholder: "वापरकर्ता नाव निवडा", password: "पासवर्ड", passwordPlaceholder: "तुमचा पासवर्ड टाका",
    confirmPassword: "पासवर्डची पुष्टी करा", confirmPasswordPlaceholder: "पासवर्ड पुन्हा टाका", passwordHint: "किमान 4 अक्षरे वापरा.",
    submit: "साइन इन करा", submitting: "साइन इन होत आहे…", registerSubmit: "खाते तयार करा", registering: "खाते तयार होत आहे…", signedInAs: "साइन इन केले आहे",
    required: "सर्व आवश्यक माहिती भरा.", passwordMismatch: "दोन्ही पासवर्ड जुळत नाहीत.",
    registered: "खाते तयार झाले. आता साइन इन करू शकता.", signInPrompt: "आधीच खाते आहे? साइन इन करा",
    signUpPrompt: "NammaFix वर नवीन आहात? खाते तयार करा", retry: "सत्र पुन्हा तपासा", logout: "साइन आउट", loggingOut: "साइन आउट होत आहे…",
    errors: { credentials: "वापरकर्ता नाव किंवा पासवर्ड चुकीचा आहे.", network: "NammaFix शी संपर्क झाला नाही. कनेक्शन तपासून पुन्हा प्रयत्न करा.", unavailable: "प्रमाणीकरण सेवा उपलब्ध नाही. थोड्या वेळाने प्रयत्न करा.", "invalid-response": "NammaFix कडून अनपेक्षित प्रमाणीकरण प्रतिसाद मिळाला. पुन्हा प्रयत्न करा.", logout: "साइन आउट करता आले नाही. कृपया पुन्हा प्रयत्न करा.", "username-taken": "हे वापरकर्ता नाव आधीच वापरले आहे.", "rate-limited": "खूप प्रयत्न झाले. कृपया थोडा वेळ थांबून पुन्हा प्रयत्न करा.", registration: "नोंदणी माहिती अमान्य आहे. 3–30 अक्षरांचे वापरकर्ता नाव आणि किमान 12 अक्षरांचा पासवर्ड द्या." }
  }
};
