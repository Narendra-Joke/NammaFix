import { useEffect, useState, type FormEvent } from "react";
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
  onRegister: (username: string, password: string, confirmPassword: string) => void;
  notice: "registered" | null;
  onModeChange: () => void;
  onRetry: () => void;
}

const languageNames: Record<Language, string> = {
  en: "English",
  hi: "हिन्दी",
  kn: "ಕನ್ನಡ",
  mr: "मराठी"
};

export default function LoginScreen({ language, pending, checking, error, notice, onLanguageChange, onSubmit, onRegister, onModeChange, onRetry }: LoginScreenProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [signUp, setSignUp] = useState(false);
  const [requiredError, setRequiredError] = useState(false);
  const copy = authCopy[language];

  useEffect(() => {
    if (notice === "registered") {
      setSignUp(false);
      setPassword("");
      setConfirmPassword("");
    }
  }, [notice]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!username.trim() || !password || (signUp && !confirmPassword)) {
      setRequiredError(true);
      return;
    }
    setRequiredError(false);
    if (signUp && password !== confirmPassword) {
      setRequiredError(false);
      return;
    }
    if (signUp) onRegister(username.trim().toLowerCase(), password, confirmPassword);
    else onSubmit(username.trim().toLowerCase(), password);
  }

  const message = requiredError ? copy.required : error === "required" ? copy.required : error ? copy.errors[error] : null;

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
        <h1 id="auth-title">{signUp ? copy.registerSubmit : copy.title}</h1>
        <p className="auth-intro">{checking ? copy.checkingHint : copy.intro}</p>

        {checking ? <div className="auth-progress" role="status" aria-live="polite"><span className="auth-spinner" aria-hidden="true" />{copy.checking}</div> : <>
          {notice === "registered" && <p className="success-message" role="status">{copy.registered}</p>}
          {message && <p className="error-message auth-error" role="alert">{message}</p>}
          <form className="auth-form" onSubmit={submit} noValidate>
            <label className="field-label" htmlFor="auth-username">{copy.username}</label>
            <input id="auth-username" name="username" type="text" autoComplete="username" minLength={3} maxLength={30} value={username} onChange={(event) => { setUsername(event.target.value); setRequiredError(false); }} placeholder={copy.usernamePlaceholder} disabled={pending} />

            <label className="field-label" htmlFor="auth-password">{copy.password}</label>
            <input id="auth-password" name="password" type="password" autoComplete={signUp ? "new-password" : "current-password"} minLength={signUp ? 4 : undefined} maxLength={72} value={password} onChange={(event) => { setPassword(event.target.value); setRequiredError(false); }} placeholder={copy.passwordPlaceholder} disabled={pending} />

            {signUp && <>
              <p className="field-hint">{copy.passwordHint}</p>
              <label className="field-label" htmlFor="auth-confirm-password">{copy.confirmPassword}</label>
              <input id="auth-confirm-password" name="confirmPassword" type="password" autoComplete="new-password" minLength={4} maxLength={72} value={confirmPassword} onChange={(event) => { setConfirmPassword(event.target.value); setRequiredError(false); }} placeholder={copy.confirmPasswordPlaceholder} disabled={pending} />
              {password && confirmPassword && password !== confirmPassword && <p className="error-message" role="alert">{copy.passwordMismatch}</p>}
            </>}

            <button className="primary-button auth-submit" type="submit" disabled={pending}>
              {pending ? (signUp ? copy.registering : copy.submitting) : (signUp ? copy.registerSubmit : copy.submit)}
            </button>
          </form>
          <button className="secondary-button auth-mode-toggle" type="button" disabled={pending} onClick={() => { setSignUp(!signUp); setPassword(""); setConfirmPassword(""); setRequiredError(false); onModeChange(); }}>
            {signUp ? copy.signInPrompt : copy.signUpPrompt}
          </button>
          {error === "network" && <button className="secondary-button auth-retry" type="button" onClick={onRetry}>{copy.retry}</button>}
        </>}
      </section>
    </main>
  );
}
