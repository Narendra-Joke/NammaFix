import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import {
  categoryFromAnswer,
  complaintDraftSchema,
  extractComplaint,
  nextMissingField,
  type Category,
  type HealthResponse,
  type Language,
  type Urgency
} from "@nammafix/shared";
import {
  classifySpeechProblem,
  getFinalSpeech,
  getSpeechRecognitionConstructor,
  recognitionLocale,
  type SpeechProblem,
  type SpeechRecognitionLike,
  type SpeechRecognitionWindow
} from "./voice/speechRecognition.js";
import { complaintFlowReducer, initialComplaintFlow } from "./complaintFlow.js";

const voiceCopy: Record<Language, {
  start: string;
  stop: string;
  listening: string;
  stopped: string;
  complete: string;
  unsupported: string;
  permissionDenied: string;
  noSpeech: string;
  serviceError: string;
  unexpectedEnd: string;
}> = {
  en: {
    start: "Speak your complaint", stop: "Stop listening", listening: "Listening… Speak now.", stopped: "Voice input stopped.", complete: "Speech added to your complaint.", unsupported: "Speech recognition is not available in this browser. You can type your complaint instead.", permissionDenied: "Microphone access was denied. Allow microphone access in your browser or type your complaint.", noSpeech: "No speech was detected. Try again or type your complaint.", serviceError: "Speech recognition failed. Check your connection and try again, or type your complaint.", unexpectedEnd: "Voice recognition ended before speech was captured. Try again or type your complaint."
  },
  hi: {
    start: "अपनी शिकायत बोलें", stop: "सुनना बंद करें", listening: "सुन रहे हैं… अब बोलें।", stopped: "आवाज़ से लिखना बंद हुआ।", complete: "बोली गई बात शिकायत में जोड़ दी गई है।", unsupported: "इस ब्राउज़र में वाक् पहचान उपलब्ध नहीं है। आप शिकायत टाइप कर सकते हैं।", permissionDenied: "माइक्रोफ़ोन की अनुमति नहीं मिली। ब्राउज़र में अनुमति दें या शिकायत टाइप करें।", noSpeech: "कोई आवाज़ नहीं मिली। फिर से बोलें या शिकायत टाइप करें।", serviceError: "वाक् पहचान विफल हुई। कनेक्शन जाँचें और फिर कोशिश करें, या शिकायत टाइप करें।", unexpectedEnd: "आवाज़ पहचानने से पहले प्रक्रिया रुक गई। फिर से कोशिश करें या शिकायत टाइप करें।"
  },
  kn: {
    start: "ನಿಮ್ಮ ದೂರನ್ನು ಮಾತನಾಡಿ", stop: "ಆಲಿಸುವುದನ್ನು ನಿಲ್ಲಿಸಿ", listening: "ಆಲಿಸಲಾಗುತ್ತಿದೆ… ಈಗ ಮಾತನಾಡಿ.", stopped: "ಧ್ವನಿ ಇನ್‌ಪುಟ್ ನಿಲ್ಲಿಸಲಾಗಿದೆ.", complete: "ಮಾತನಾಡಿದ ಪಠ್ಯವನ್ನು ದೂರಿಗೆ ಸೇರಿಸಲಾಗಿದೆ.", unsupported: "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಮಾತು ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ. ನೀವು ದೂರನ್ನು ಟೈಪ್ ಮಾಡಬಹುದು.", permissionDenied: "ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಅನುಮತಿ ನೀಡಿ ಅಥವಾ ದೂರನ್ನು ಟೈಪ್ ಮಾಡಿ.", noSpeech: "ಮಾತು ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ದೂರನ್ನು ಟೈಪ್ ಮಾಡಿ.", serviceError: "ಮಾತು ಗುರುತಿಸುವಿಕೆ ವಿಫಲವಾಗಿದೆ. ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ದೂರನ್ನು ಟೈಪ್ ಮಾಡಿ.", unexpectedEnd: "ಮಾತು ಸೆರೆಹಿಡಿಯುವ ಮೊದಲು ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ನಿಂತಿತು. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ದೂರನ್ನು ಟೈಪ್ ಮಾಡಿ."
  },
  mr: {
    start: "तुमची तक्रार बोला", stop: "ऐकणे थांबवा", listening: "ऐकत आहोत… आता बोला.", stopped: "आवाजाद्वारे मजकूर भरणे थांबवले.", complete: "बोललेला मजकूर तक्रारीत जोडला आहे.", unsupported: "या ब्राउझरमध्ये आवाज ओळखण्याची सुविधा उपलब्ध नाही. तुम्ही तक्रार टाइप करू शकता.", permissionDenied: "मायक्रोफोनची परवानगी नाकारली. ब्राउझरमध्ये परवानगी द्या किंवा तक्रार टाइप करा.", noSpeech: "आवाज ऐकू आला नाही. पुन्हा प्रयत्न करा किंवा तक्रार टाइप करा.", serviceError: "आवाज ओळखता आला नाही. कनेक्शन तपासून पुन्हा प्रयत्न करा किंवा तक्रार टाइप करा.", unexpectedEnd: "आवाज टिपण्यापूर्वी ओळख प्रक्रिया थांबली. पुन्हा प्रयत्न करा किंवा तक्रार टाइप करा."
  }
};

type VoiceStatus = "idle" | "starting" | "listening" | "stopped" | "complete";

const copy = {
  en: {
    eyebrow: "CIVIC REPORTING, MADE SIMPLE", title: "Tell us what needs fixing.", intro: "Describe a local issue in your own words. You can type in English, Hindi, Kannada, or mix them.", language: "Language", home: "NammaFix home", complaint: "What is happening?", languageHint: "English · हिन्दी · ಕನ್ನಡ", placeholder: "For example: There is a pothole near Jayanagar 4th Block…", description: "Complaint description", dictationHint: "Type directly or use any dictation tool in this focused text box.", analyze: "Find complaint details", detailsTitle: "Complaint details", detailsInstructions: "Review and edit every field before continuing.", category: "Issue category", location: "Location", urgency: "Urgency", categoryQuestion: "What kind of civic issue is this? Choose the closest category.", locationQuestion: "Where is the issue? Add a landmark, street, or area.", next: "Validate details", required: "Please complete the highlighted information to continue.", invalid: "Please review the complaint details.", ready: "Details are valid and ready for review.", health: "NammaFix service", connecting: "Connecting to NammaFix…", online: "online", unavailable: "temporarily unavailable", choose: "Choose a category", selectLanguage: "Select language", categories: { pothole: "Pothole", garbage: "Garbage", streetlight: "Streetlight", water: "Water supply", drainage: "Drainage", road_damage: "Road damage", other: "Other civic issue" }, urgencies: { low: "Low", medium: "Medium", high: "High" }
  },
  hi: {
    eyebrow: "नागरिक समस्या दर्ज करना आसान", title: "बताइए, क्या ठीक होना चाहिए।", intro: "अपने इलाके की समस्या अपने शब्दों में बताएं। हिंदी, अंग्रेज़ी या कन्नड़ में लिखें, या भाषाएं मिलाएं।", language: "भाषा", home: "NammaFix मुखपृष्ठ", complaint: "क्या समस्या है?", languageHint: "हिन्दी · English · ಕನ್ನಡ", placeholder: "उदाहरण: जय नगर 4th Block के पास सड़क पर गड्ढा है…", description: "समस्या का विवरण", dictationHint: "यहाँ लिखें या इस सक्रिय टेक्स्ट बॉक्स में किसी भी डिक्टेशन टूल का उपयोग करें।", analyze: "समस्या की जानकारी पहचानें", detailsTitle: "समस्या की जानकारी", detailsInstructions: "आगे बढ़ने से पहले हर जानकारी जाँचें और संपादित करें।", category: "समस्या की श्रेणी", location: "स्थान", urgency: "प्राथमिकता", categoryQuestion: "यह किस तरह की नागरिक समस्या है? सबसे उपयुक्त श्रेणी चुनें।", locationQuestion: "समस्या कहाँ है? कोई पहचान की जगह, सड़क या इलाका लिखें।", next: "जानकारी जाँचें", required: "आगे बढ़ने के लिए खाली जानकारी भरें।", invalid: "कृपया समस्या की जानकारी जाँचें।", ready: "जानकारी सही है और समीक्षा के लिए तैयार है।", health: "NammaFix सेवा", connecting: "NammaFix से जुड़ रहे हैं…", online: "सेवा चालू है", unavailable: "सेवा अभी उपलब्ध नहीं है", choose: "श्रेणी चुनें", selectLanguage: "भाषा चुनें", categories: { pothole: "सड़क का गड्ढा", garbage: "कचरा", streetlight: "स्ट्रीट लाइट", water: "पानी की आपूर्ति", drainage: "नाली / जल निकासी", road_damage: "खराब सड़क", other: "अन्य नागरिक समस्या" }, urgencies: { low: "कम", medium: "मध्यम", high: "ज़्यादा" }
  },
  kn: {
    eyebrow: "ನಾಗರಿಕ ಸಮಸ್ಯೆ ವರದಿ ಸುಲಭ", title: "ಏನು ಸರಿಪಡಿಸಬೇಕು ಎಂದು ತಿಳಿಸಿ.", intro: "ನಿಮ್ಮ ಪ್ರದೇಶದ ಸಮಸ್ಯೆಯನ್ನು ನಿಮ್ಮ ಮಾತಿನಲ್ಲಿ ವಿವರಿಸಿ. ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್ ಅಥವಾ ಹಿಂದಿಯಲ್ಲಿ ಬರೆಯಬಹುದು.", language: "ಭಾಷೆ", home: "NammaFix ಮುಖಪುಟ", complaint: "ಏನು ಸಮಸ್ಯೆ ಇದೆ?", languageHint: "ಕನ್ನಡ · English · हिन्दी", placeholder: "ಉದಾಹರಣೆ: ಜಯನಗರ 4ನೇ ಬ್ಲಾಕ್ ಹತ್ತಿರ ರಸ್ತೆಯಲ್ಲಿ ಗುಂಡಿ ಇದೆ…", description: "ಸಮಸ್ಯೆಯ ವಿವರಣೆ", dictationHint: "ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಈ ಪಠ್ಯ ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ಯಾವುದೇ ಡಿಕ್ಟೇಶನ್ ಸಾಧನ ಬಳಸಿ.", analyze: "ಸಮಸ್ಯೆಯ ವಿವರಗಳನ್ನು ಗುರುತಿಸಿ", detailsTitle: "ಸಮಸ್ಯೆಯ ವಿವರಗಳು", detailsInstructions: "ಮುಂದುವರಿಯುವ ಮೊದಲು ಎಲ್ಲಾ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ತಿದ್ದುಪಡಿ ಮಾಡಿ.", category: "ಸಮಸ್ಯೆಯ ವರ್ಗ", location: "ಸ್ಥಳ", urgency: "ತುರ್ತು ಮಟ್ಟ", categoryQuestion: "ಇದು ಯಾವ ರೀತಿಯ ನಾಗರಿಕ ಸಮಸ್ಯೆ? ಹತ್ತಿರದ ವರ್ಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ.", locationQuestion: "ಸಮಸ್ಯೆ ಎಲ್ಲಿದೆ? ಹತ್ತಿರದ ಗುರುತು, ರಸ್ತೆ ಅಥವಾ ಪ್ರದೇಶವನ್ನು ನಮೂದಿಸಿ.", next: "ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ", required: "ಮುಂದುವರಿಯಲು ಖಾಲಿ ಮಾಹಿತಿಯನ್ನು ಭರ್ತಿ ಮಾಡಿ.", invalid: "ಸಮಸ್ಯೆಯ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.", ready: "ವಿವರಗಳು ಸರಿಯಾಗಿವೆ ಮತ್ತು ಪರಿಶೀಲನೆಗೆ ಸಿದ್ಧವಾಗಿವೆ.", health: "NammaFix ಸೇವೆ", connecting: "NammaFix ಸಂಪರ್ಕಿಸಲಾಗುತ್ತಿದೆ…", online: "ಸೇವೆ ಲಭ್ಯವಿದೆ", unavailable: "ಸೇವೆ ತಾತ್ಕಾಲಿಕವಾಗಿ ಲಭ್ಯವಿಲ್ಲ", choose: "ವರ್ಗ ಆಯ್ಕೆಮಾಡಿ", selectLanguage: "ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ", categories: { pothole: "ರಸ್ತೆ ಗುಂಡಿ", garbage: "ಕಸ", streetlight: "ಬೀದಿ ದೀಪ", water: "ನೀರಿನ ಪೂರೈಕೆ", drainage: "ಚರಂಡಿ", road_damage: "ಹಾಳಾದ ರಸ್ತೆ", other: "ಇತರ ನಾಗರಿಕ ಸಮಸ್ಯೆ" }, urgencies: { low: "ಕಡಿಮೆ", medium: "ಮಧ್ಯಮ", high: "ಹೆಚ್ಚು" }
  },
  mr: {
    eyebrow: "नागरी समस्या नोंदवणे सोपे", title: "काय दुरुस्त करायचे आहे ते सांगा.", intro: "तुमच्या परिसरातील समस्या तुमच्या शब्दांत सांगा. मराठी, हिंदी, कन्नड किंवा इंग्रजीत लिहा; भाषा मिसळू शकता.", language: "भाषा", home: "NammaFix मुख्यपृष्ठ", complaint: "काय समस्या आहे?", languageHint: "मराठी · हिन्दी · ಕನ್ನಡ · English", placeholder: "उदाहरण: बीटीएम लेआउटमध्ये मोठा खड्डा आहे…", description: "समस्येचे वर्णन", dictationHint: "इथे थेट टाइप करा किंवा या मजकूर क्षेत्रात डिक्टेशन साधन वापरा.", analyze: "समस्येचे तपशील शोधा", detailsTitle: "तक्रारीचे तपशील", detailsInstructions: "पुढे जाण्यापूर्वी प्रत्येक तपशील तपासा आणि संपादित करा.", category: "समस्येचा प्रकार", location: "ठिकाण", urgency: "तातडीची पातळी", categoryQuestion: "ही कोणत्या प्रकारची नागरी समस्या आहे? जवळचा प्रकार निवडा.", locationQuestion: "समस्या कुठे आहे? जवळची खूण, रस्ता किंवा परिसर लिहा.", next: "तपशील तपासा", required: "पुढे जाण्यासाठी रिकामी माहिती भरा.", invalid: "कृपया तक्रारीचे तपशील तपासा.", ready: "तपशील योग्य आहेत आणि तपासणीसाठी तयार आहेत.", health: "NammaFix सेवा", connecting: "NammaFix शी जोडत आहोत…", online: "सेवा सुरू आहे", unavailable: "सेवा सध्या उपलब्ध नाही", choose: "समस्येचा प्रकार निवडा", selectLanguage: "भाषा निवडा", categories: { pothole: "रस्त्यावरील खड्डा", garbage: "कचरा", streetlight: "रस्त्यावरील दिवा", water: "पाणीपुरवठा", drainage: "गटार / निचरा", road_damage: "खराब रस्ता", other: "इतर नागरी समस्या" }, urgencies: { low: "कमी", medium: "मध्यम", high: "जास्त" }
  }
} as const;

const translationNotice: Record<Language, string> = {
  en: "Complaint text stays in the language you entered. Offline translation is not available.",
  hi: "शिकायत का मूल पाठ उसी भाषा में रहेगा जिसमें आपने लिखा है। ऑफ़लाइन अनुवाद उपलब्ध नहीं है।",
  kn: "ದೂರು ಪಠ್ಯವನ್ನು ನೀವು ಬರೆದ ಮೂಲ ಭಾಷೆಯಲ್ಲೇ ಉಳಿಸಲಾಗುತ್ತದೆ. ಆಫ್‌ಲೈನ್ ಅನುವಾದ ಲಭ್ಯವಿಲ್ಲ.",
  mr: "तक्रारीचा मजकूर तुम्ही लिहिलेल्या मूळ भाषेतच राहील. ऑफलाइन भाषांतर उपलब्ध नाही."
};

const reviewCopy: Record<Language, { title: string; instructions: string; edit: string; confirm: string; confirmedTitle: string; confirmedMessage: string }> = {
  en: { title: "Review your complaint", instructions: "Check these details before confirming.", edit: "Back to edit", confirm: "Confirm these details", confirmedTitle: "Details confirmed", confirmedMessage: "You confirmed this complaint summary. No report has been submitted.", },
  hi: { title: "अपनी शिकायत की समीक्षा करें", instructions: "पुष्टि करने से पहले इन विवरणों को जाँचें।", edit: "वापस जाकर संपादित करें", confirm: "इन विवरणों की पुष्टि करें", confirmedTitle: "विवरण की पुष्टि हो गई", confirmedMessage: "आपने शिकायत के इन विवरणों की पुष्टि की है। कोई रिपोर्ट जमा नहीं की गई है।" },
  kn: { title: "ನಿಮ್ಮ ದೂರನ್ನು ಪರಿಶೀಲಿಸಿ", instructions: "ದೃಢೀಕರಿಸುವ ಮೊದಲು ಈ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.", edit: "ಹಿಂದಕ್ಕೆ ಹೋಗಿ ತಿದ್ದುಪಡಿ ಮಾಡಿ", confirm: "ಈ ವಿವರಗಳನ್ನು ದೃಢೀಕರಿಸಿ", confirmedTitle: "ವಿವರಗಳು ದೃಢೀಕರಿಸಲಾಗಿದೆ", confirmedMessage: "ನೀವು ಈ ದೂರಿನ ವಿವರಗಳನ್ನು ದೃಢೀಕರಿಸಿದ್ದೀರಿ. ಯಾವುದೇ ವರದಿ ಸಲ್ಲಿಸಲಾಗಿಲ್ಲ." },
  mr: { title: "तुमच्या तक्रारीचा आढावा घ्या", instructions: "पुष्टी करण्यापूर्वी हे तपशील तपासा.", edit: "मागे जाऊन संपादित करा", confirm: "या तपशीलांची पुष्टी करा", confirmedTitle: "तपशीलांची पुष्टी झाली", confirmedMessage: "तुम्ही या तक्रारीच्या तपशीलांची पुष्टी केली आहे. कोणतीही तक्रार सादर केलेली नाही." }
};

type HealthState = "checking" | "ok" | "unavailable";

export default function App() {
  const [health, setHealth] = useState<HealthState>("checking");
  const [flow, dispatch] = useReducer(complaintFlowReducer, initialComplaintFlow);
  const [error, setError] = useState("");
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("idle");
  const [voiceProblem, setVoiceProblem] = useState<SpeechProblem | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const userStoppedRecognition = useRef(false);
  const recognitionFailed = useRef(false);
  const capturedFinalSpeech = useRef(false);
  const { language, stage, analyzed } = flow;
  const { description: originalComplaint, category, location, urgency } = flow.draft;
  const t = copy[language];
  const voice = voiceCopy[language];
  const review = reviewCopy[language];
  const missing = useMemo(() => analyzed ? nextMissingField(category, location) : null, [analyzed, category, location]);

  useEffect(() => {
    if (!getSpeechRecognitionConstructor(window as unknown as SpeechRecognitionWindow)) {
      setVoiceProblem("unsupported");
    }
    fetch("/api/health")
      .then((response) => {
        if (!response.ok) throw new Error("Health endpoint returned an error");
        return response.json() as Promise<HealthResponse>;
      })
      .then((body) => setHealth(body.status === "ok" ? "ok" : "unavailable"))
      .catch(() => setHealth("unavailable"));
  }, []);

  function startVoiceRecognition() {
    const Recognition = getSpeechRecognitionConstructor(window as unknown as SpeechRecognitionWindow);
    if (!Recognition) {
      setVoiceProblem("unsupported");
      return;
    }

    const recognition = new Recognition();
    recognition.lang = recognitionLocale[language];
    recognition.continuous = false;
    recognition.interimResults = true;
    recognitionRef.current = recognition;
    userStoppedRecognition.current = false;
    recognitionFailed.current = false;
    capturedFinalSpeech.current = false;
    setVoiceProblem(null);
    setVoiceStatus("starting");

    recognition.onstart = () => setVoiceStatus("listening");
    recognition.onresult = (event) => {
      const finalSpeech = getFinalSpeech(event);
      if (!finalSpeech) return;
      capturedFinalSpeech.current = true;
      dispatch({ type: "append-speech", text: finalSpeech });
    };
    recognition.onerror = (event) => {
      const problem = classifySpeechProblem(event.error);
      if (problem) {
        recognitionFailed.current = true;
        setVoiceProblem(problem);
      }
      setVoiceStatus("idle");
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setVoiceStatus("idle");
      if (recognitionFailed.current) return;
      if (userStoppedRecognition.current) setVoiceStatus("stopped");
      else if (capturedFinalSpeech.current) setVoiceStatus("complete");
      else setVoiceProblem("unexpectedEnd");
    };

    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setVoiceStatus("idle");
      setVoiceProblem("serviceError");
    }
  }

  function stopVoiceRecognition() {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    userStoppedRecognition.current = true;
    try {
      recognition.stop();
      setVoiceStatus("stopped");
    } catch {
      setVoiceProblem("serviceError");
      setVoiceStatus("idle");
    }
  }

  function analyze() {
    const result = extractComplaint(originalComplaint, language);
    dispatch({ type: "apply-extraction", category: result.category ?? "", location: result.location, urgency: result.urgency });
    setError("");
  }

  function validate() {
    if (missing) {
      setError(t.required);
      document.getElementById(missing)?.focus();
      return;
    }
    const result = complaintDraftSchema.safeParse(flow.draft);
    if (!result.success) {
      setError(t.invalid);
      return;
    }
    setError("");
    dispatch({ type: "open-review" });
  }

  function chooseCategoryAnswer(value: string) {
    const match = categoryFromAnswer(value);
    dispatch({ type: "set-category", category: match ?? value as Category | "" });
    setError("");
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label={t.home}><span className="brand-mark" aria-hidden="true">N</span><span>NammaFix</span></a>
        <label className="language-picker"><span>{t.language}</span>
        <select value={language} onChange={(event) => dispatch({ type: "set-language", language: event.target.value as Language })} aria-label={t.selectLanguage}>
            <option value="en">English</option><option value="hi">हिन्दी</option><option value="kn">ಕನ್ನಡ</option><option value="mr">मराठी</option>
          </select>
        </label>
      </header>

      <section className="intro-panel" id="top">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p className="intro-copy">{t.intro}</p>
      </section>

      <section className="form-card" aria-label={stage === "details" ? t.complaint : review.title}>
        {stage === "details" && <>
        <div className="section-heading"><span className="step-number">01</span><div><h2>{t.complaint}</h2><p>{t.languageHint}</p></div></div>
        <label className="field-label" htmlFor="description">{t.description}</label>
        <textarea id="description" rows={5} value={originalComplaint} onChange={(event) => { dispatch({ type: "set-description", description: event.target.value }); setError(""); }} placeholder={t.placeholder} />
        <div className="voice-control">
          <button className="voice-button" type="button" onClick={voiceStatus === "listening" ? stopVoiceRecognition : startVoiceRecognition} disabled={voiceStatus === "starting"} aria-pressed={voiceStatus === "listening"}>
            <span aria-hidden="true">{voiceStatus === "listening" ? "■" : "🎙"}</span>{voiceStatus === "listening" ? voice.stop : voice.start}
          </button>
          <span className="voice-locale">{recognitionLocale[language]}</span>
        </div>
        {(voiceStatus !== "idle" || voiceProblem) && <p className={`voice-message ${voiceProblem ? "voice-error" : ""}`} role="status" aria-live="polite">
          {voiceProblem ? voice[voiceProblem] : voiceStatus === "starting" || voiceStatus === "listening" ? voice.listening : voiceStatus === "stopped" ? voice.stopped : voice.complete ? voice.complete : ""}
        </p>}
        <p className="field-hint">{t.dictationHint}</p>
        <p className="field-hint translation-notice">{translationNotice[language]}</p>
        <button className="primary-button" type="button" onClick={analyze} disabled={!originalComplaint.trim()}>{t.analyze}<span aria-hidden="true">→</span></button>

        {analyzed && <div className="details-panel">
          <div className="section-heading compact"><span className="step-number">02</span><div><h2>{t.detailsTitle}</h2><p>{t.detailsInstructions}</p></div></div>
          {missing === "category" && <p className="follow-up" role="status">{t.categoryQuestion}</p>}
          <label className="field-label" htmlFor="category">{t.category}</label>
          <select id="category" value={category} onChange={(event) => chooseCategoryAnswer(event.target.value)} aria-required="true">
            <option value="">{t.choose}</option>
            {Object.entries(t.categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>

          {missing === "location" && <p className="follow-up" role="status">{t.locationQuestion}</p>}
          <label className="field-label" htmlFor="location">{t.location}</label>
          <input id="location" value={location} onChange={(event) => { dispatch({ type: "set-location", location: event.target.value }); setError(""); }} placeholder={t.locationQuestion} aria-required="true" />

          <label className="field-label" htmlFor="urgency">{t.urgency}</label>
          <select id="urgency" value={urgency} onChange={(event) => { dispatch({ type: "set-urgency", urgency: event.target.value as Urgency }); setError(""); }}>
            {(["low", "medium", "high"] as const).map((value) => <option key={value} value={value}>{t.urgencies[value]}</option>)}
          </select>

          {error && <p className="error-message" role="alert">{error}</p>}
          <button className="primary-button" type="button" onClick={validate}>{t.next}<span aria-hidden="true">→</span></button>
        </div>}
        </>}

        {stage !== "details" && <div className="review-panel">
          <div className="section-heading compact"><span className="step-number">03</span><div><h2>{stage === "confirmed" ? review.confirmedTitle : review.title}</h2><p>{stage === "confirmed" ? review.confirmedMessage : review.instructions}</p></div></div>
          <dl className="review-summary">
            <div><dt>{t.description}</dt><dd className="review-description">{originalComplaint}</dd></div>
            <div><dt>{t.category}</dt><dd>{category ? t.categories[category] : "—"}</dd></div>
            <div><dt>{t.location}</dt><dd>{location}</dd></div>
            <div><dt>{t.urgency}</dt><dd>{t.urgencies[urgency]}</dd></div>
          </dl>
          <div className="review-actions">
            <button className="secondary-button" type="button" onClick={() => { dispatch({ type: "back-to-edit" }); setError(""); }}>{review.edit}</button>
            {stage === "review" && <button className="primary-button" type="button" onClick={() => dispatch({ type: "confirm" })}>{review.confirm}<span aria-hidden="true">→</span></button>}
          </div>
        </div>}
      </section>

      <footer className="service-status" role="status" aria-live="polite">
        <span className={`status-dot ${health}`} aria-hidden="true" />
        {health === "checking" ? t.connecting : health === "ok" ? `${t.health}: ${t.online}` : `${t.health}: ${t.unavailable}`}
      </footer>
    </main>
  );
}
