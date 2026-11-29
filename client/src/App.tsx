import { useEffect, useMemo, useState } from "react";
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

const copy = {
  en: {
    eyebrow: "CIVIC REPORTING, MADE SIMPLE", title: "Tell us what needs fixing.", intro: "Describe a local issue in your own words. You can type in English, Hindi, Kannada, or mix them.", language: "Language", complaint: "What is happening?", placeholder: "For example: There is a pothole near Jayanagar 4th Block…", analyze: "Find complaint details", category: "Issue category", location: "Location", urgency: "Urgency", description: "Complaint description", categoryQuestion: "What kind of civic issue is this? Choose the closest category.", locationQuestion: "Where is the issue? Add a landmark, street, or area.", next: "Validate details", required: "Please complete the highlighted information to continue.", invalid: "Please review the complaint details.", ready: "Details are valid and ready for review.", health: "NammaFix service", choose: "Choose a category", selectLanguage: "Select language", categories: { pothole: "Pothole", garbage: "Garbage", streetlight: "Streetlight", water: "Water supply", drainage: "Drainage", road_damage: "Road damage", other: "Other civic issue" }, urgencies: { low: "Low", medium: "Medium", high: "High" }
  },
  hi: {
    eyebrow: "नागरिक समस्या दर्ज करना आसान", title: "बताइए, क्या ठीक होना चाहिए।", intro: "अपने इलाके की समस्या अपने शब्दों में बताएं। हिंदी, अंग्रेज़ी या कन्नड़ में लिखें, या भाषाएं मिलाएं।", language: "भाषा", complaint: "क्या समस्या है?", placeholder: "उदाहरण: जय नगर 4th Block के पास सड़क पर गड्ढा है…", analyze: "समस्या की जानकारी पहचानें", category: "समस्या की श्रेणी", location: "स्थान", urgency: "प्राथमिकता", description: "समस्या का विवरण", categoryQuestion: "यह किस तरह की नागरिक समस्या है? सबसे उपयुक्त श्रेणी चुनें।", locationQuestion: "समस्या कहाँ है? कोई पहचान की जगह, सड़क या इलाका लिखें।", next: "जानकारी जाँचें", required: "आगे बढ़ने के लिए खाली जानकारी भरें।", invalid: "कृपया समस्या की जानकारी जाँचें।", ready: "जानकारी सही है और समीक्षा के लिए तैयार है।", health: "NammaFix सेवा", choose: "श्रेणी चुनें", selectLanguage: "भाषा चुनें", categories: { pothole: "सड़क का गड्ढा", garbage: "कचरा", streetlight: "स्ट्रीट लाइट", water: "पानी की आपूर्ति", drainage: "नाली / जल निकासी", road_damage: "खराब सड़क", other: "अन्य नागरिक समस्या" }, urgencies: { low: "कम", medium: "मध्यम", high: "ज़्यादा" }
  },
  kn: {
    eyebrow: "ನಾಗರಿಕ ಸಮಸ್ಯೆ ವರದಿ ಸುಲಭ", title: "ಏನು ಸರಿಪಡಿಸಬೇಕು ಎಂದು ತಿಳಿಸಿ.", intro: "ನಿಮ್ಮ ಪ್ರದೇಶದ ಸಮಸ್ಯೆಯನ್ನು ನಿಮ್ಮ ಮಾತಿನಲ್ಲಿ ವಿವರಿಸಿ. ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್ ಅಥವಾ ಹಿಂದಿಯಲ್ಲಿ ಬರೆಯಬಹುದು.", language: "ಭಾಷೆ", complaint: "ಏನು ಸಮಸ್ಯೆ ಇದೆ?", placeholder: "ಉದಾಹರಣೆ: ಜಯನಗರ 4ನೇ ಬ್ಲಾಕ್ ಹತ್ತಿರ ರಸ್ತೆಯಲ್ಲಿ ಗುಂಡಿ ಇದೆ…", analyze: "ಸಮಸ್ಯೆಯ ವಿವರಗಳನ್ನು ಗುರುತಿಸಿ", category: "ಸಮಸ್ಯೆಯ ವರ್ಗ", location: "ಸ್ಥಳ", urgency: "ತುರ್ತು ಮಟ್ಟ", description: "ಸಮಸ್ಯೆಯ ವಿವರಣೆ", categoryQuestion: "ಇದು ಯಾವ ರೀತಿಯ ನಾಗರಿಕ ಸಮಸ್ಯೆ? ಹತ್ತಿರದ ವರ್ಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ.", locationQuestion: "ಸಮಸ್ಯೆ ಎಲ್ಲಿದೆ? ಹತ್ತಿರದ ಗುರುತು, ರಸ್ತೆ ಅಥವಾ ಪ್ರದೇಶವನ್ನು ನಮೂದಿಸಿ.", next: "ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ", required: "ಮುಂದುವರಿಯಲು ಖಾಲಿ ಮಾಹಿತಿಯನ್ನು ಭರ್ತಿ ಮಾಡಿ.", invalid: "ಸಮಸ್ಯೆಯ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.", ready: "ವಿವರಗಳು ಸರಿಯಾಗಿವೆ ಮತ್ತು ಪರಿಶೀಲನೆಗೆ ಸಿದ್ಧವಾಗಿವೆ.", health: "NammaFix ಸೇವೆ", choose: "ವರ್ಗ ಆಯ್ಕೆಮಾಡಿ", selectLanguage: "ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ", categories: { pothole: "ರಸ್ತೆ ಗುಂಡಿ", garbage: "ಕಸ", streetlight: "ಬೀದಿ ದೀಪ", water: "ನೀರಿನ ಪೂರೈಕೆ", drainage: "ಚರಂಡಿ", road_damage: "ಹಾಳಾದ ರಸ್ತೆ", other: "ಇತರ ನಾಗರಿಕ ಸಮಸ್ಯೆ" }, urgencies: { low: "ಕಡಿಮೆ", medium: "ಮಧ್ಯಮ", high: "ಹೆಚ್ಚು" }
  }
} as const;

type HealthState = "checking" | "ok" | "unavailable";

export default function App() {
  const [health, setHealth] = useState<HealthState>("checking");
  const [language, setLanguage] = useState<Language>("en");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [location, setLocation] = useState("");
  const [urgency, setUrgency] = useState<Urgency>("medium");
  const [analyzed, setAnalyzed] = useState(false);
  const [validated, setValidated] = useState(false);
  const [error, setError] = useState("");
  const t = copy[language];
  const missing = useMemo(() => analyzed ? nextMissingField(category, location) : null, [analyzed, category, location]);

  useEffect(() => {
    fetch("/api/health")
      .then((response) => {
        if (!response.ok) throw new Error("Health endpoint returned an error");
        return response.json() as Promise<HealthResponse>;
      })
      .then((body) => setHealth(body.status === "ok" ? "ok" : "unavailable"))
      .catch(() => setHealth("unavailable"));
  }, []);

  function analyze() {
    const result = extractComplaint(description, language);
    setCategory(result.category ?? "");
    setLocation(result.location);
    setUrgency(result.urgency);
    setAnalyzed(true);
    setValidated(false);
    setError("");
  }

  function validate() {
    if (missing) {
      setError(t.required);
      document.getElementById(missing)?.focus();
      return;
    }
    const result = complaintDraftSchema.safeParse({ description, category, location, urgency });
    if (!result.success) {
      setError(t.invalid);
      return;
    }
    setError("");
    setValidated(true);
  }

  function chooseCategoryAnswer(value: string) {
    setCategory(value as Category | "");
    const match = categoryFromAnswer(value);
    if (match) setCategory(match);
    setValidated(false);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="NammaFix home"><span className="brand-mark" aria-hidden="true">N</span><span>NammaFix</span></a>
        <label className="language-picker"><span>{t.language}</span>
          <select value={language} onChange={(event) => setLanguage(event.target.value as Language)} aria-label={t.selectLanguage}>
            <option value="en">English</option><option value="hi">हिन्दी</option><option value="kn">ಕನ್ನಡ</option>
          </select>
        </label>
      </header>

      <section className="intro-panel" id="top">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p className="intro-copy">{t.intro}</p>
      </section>

      <section className="form-card" aria-label={t.complaint}>
        <div className="section-heading"><span className="step-number">01</span><div><h2>{t.complaint}</h2><p>English · हिन्दी · ಕನ್ನಡ</p></div></div>
        <label className="field-label" htmlFor="description">{t.description}</label>
        <textarea id="description" rows={5} value={description} onChange={(event) => { setDescription(event.target.value); setValidated(false); }} placeholder={t.placeholder} />
        <p className="field-hint">You can type directly or use any dictation tool in this focused text box.</p>
        <button className="primary-button" type="button" onClick={analyze} disabled={!description.trim()}>{t.analyze}<span aria-hidden="true">→</span></button>

        {analyzed && <div className="details-panel">
          <div className="section-heading compact"><span className="step-number">02</span><div><h2>Complaint details</h2><p>Review and edit every field before continuing.</p></div></div>
          {missing === "category" && <p className="follow-up" role="status">{t.categoryQuestion}</p>}
          <label className="field-label" htmlFor="category">{t.category}</label>
          <select id="category" value={category} onChange={(event) => chooseCategoryAnswer(event.target.value)} aria-required="true">
            <option value="">{t.choose}</option>
            {Object.entries(t.categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>

          {missing === "location" && <p className="follow-up" role="status">{t.locationQuestion}</p>}
          <label className="field-label" htmlFor="location">{t.location}</label>
          <input id="location" value={location} onChange={(event) => { setLocation(event.target.value); setValidated(false); }} placeholder={t.locationQuestion} aria-required="true" />

          <label className="field-label" htmlFor="urgency">{t.urgency}</label>
          <select id="urgency" value={urgency} onChange={(event) => { setUrgency(event.target.value as Urgency); setValidated(false); }}>
            {(["low", "medium", "high"] as const).map((value) => <option key={value} value={value}>{t.urgencies[value]}</option>)}
          </select>

          {error && <p className="error-message" role="alert">{error}</p>}
          <button className="primary-button" type="button" onClick={validate}>{t.next}<span aria-hidden="true">→</span></button>
          {validated && <p className="success-message" role="status">{t.ready}</p>}
        </div>}
      </section>

      <footer className="service-status" role="status" aria-live="polite">
        <span className={`status-dot ${health}`} aria-hidden="true" />
        {health === "checking" ? "Connecting to NammaFix…" : health === "ok" ? `${t.health}: online` : `${t.health}: temporarily unavailable`}
      </footer>
    </main>
  );
}
