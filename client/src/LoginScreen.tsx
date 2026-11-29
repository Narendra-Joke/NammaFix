import { useState, type FormEvent } from "react";
import type { Language } from "@nammafix/shared";
import type { AuthErrorCode } from "./authClient.js";
import { authCopy } from "./authCopy.js";

interface LoginScreenProps {
  language: Language;
  pending: boolean;
  checking: boolean;
  error: AuthErrorCode | "required" | null;
  onLanguageChange: (language: Language) => void;
  onSubmit: (username: string, password: string) => void;
  onRetry: () => void;
}

const languageNames: Record<Language, string> = {
  en: "English",
  hi: "हिन्दी",
  kn: "ಕನ್ನಡ",
  mr: "मराठी"
};

export default function LoginScreen({ language, pending, checking, error, onLanguageChange, onSubmit, onRetry }: LoginScreenProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [requiredError, setRequiredError] = useState(false);
  const copy = authCopy[language];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!username.trim() || !password) {
      setRequiredError(true);
      return;
    }
    setRequiredError(false);
    onSubmit(username.trim(), password);
  }

  const message = requiredError ? copy.required : error && error !== "required" ? copy.errors[error] : null;

  return (
    <main className="auth-page">
      <header className="topbar auth-topbar">
        <a className="brand" href="#auth" aria-label="NammaFix"><span className="brand-mark" aria-hidden="true">N</span><span>NammaFix</span></a>
        <label className="language-picker auth-language-picker">
          <span>{language === "en" ? "Language" : language === "hi" ? "भाषा" : language === "kn" ? "ಭಾಷೆ" : "भाषा"}</span>
          <select value={language} onChange={(event) => onLanguageChange(event.target.value as Language)} aria-label={language === "en" ? "Select language" : language === "hi" ? "भाषा चुनें" : language === "kn" ? "ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ" : "भाषा निवडा"}>
            {(Object.keys(languageNames) as Language[]).map((value) => <option key={value} value={value}>{languageNames[value]}</option>)}
          </select>
        </label>
      </header>

      <section className="auth-card" id="auth" aria-labelledby="auth-title" aria-busy={checking || pending}>
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1 id="auth-title">{copy.title}</h1>
        <p className="auth-intro">{checking ? copy.checkingHint : copy.intro}</p>

        {checking ? <div className="auth-progress" role="status" aria-live="polite"><span className="auth-spinner" aria-hidden="true" />{copy.checking}</div> : <>
          {message && <p className="error-message auth-error" role="alert">{message}</p>}
          <form className="auth-form" onSubmit={submit} noValidate>
            <label className="field-label" htmlFor="auth-username">{copy.username}</label>
            <input id="auth-username" name="username" type="text" autoComplete="username" value={username} onChange={(event) => { setUsername(event.target.value); setRequiredError(false); }} placeholder={copy.usernamePlaceholder} disabled={pending} />

            <label className="field-label" htmlFor="auth-password">{copy.password}</label>
            <input id="auth-password" name="password" type="password" autoComplete="current-password" value={password} onChange={(event) => { setPassword(event.target.value); setRequiredError(false); }} placeholder={copy.passwordPlaceholder} disabled={pending} />

            <button className="primary-button auth-submit" type="submit" disabled={pending}>
              {pending ? copy.submitting : copy.submit}
            </button>
          </form>
          {error === "network" && <button className="secondary-button auth-retry" type="button" onClick={onRetry}>{copy.retry}</button>}
        </>}
      </section>
    </main>
  );
}
