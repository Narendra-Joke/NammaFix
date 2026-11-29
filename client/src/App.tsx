import { useEffect, useState } from "react";
import type { HealthResponse } from "@nammafix/shared";

export default function App() {
  const [health, setHealth] = useState<"checking" | "ok" | "unavailable">("checking");

  useEffect(() => {
    fetch("/api/health")
      .then((response) => {
        if (!response.ok) throw new Error("Health endpoint returned an error");
        return response.json() as Promise<HealthResponse>;
      })
      .then((body) => setHealth(body.status === "ok" ? "ok" : "unavailable"))
      .catch(() => setHealth("unavailable"));
  }, []);

  return (
    <main className="page-shell">
      <header className="brand"><span className="brand-mark" aria-hidden="true">N</span><span>NammaFix</span></header>
      <section className="welcome" aria-labelledby="welcome-title">
        <p className="eyebrow">YOUR NEIGHBOURHOOD, HEARD</p>
        <h1 id="welcome-title">Make your neighbourhood better, together.</h1>
        <p className="intro">A simple way to report local civic issues. Speak or type in the language that feels right to you.</p>
        <button className="primary-button" type="button" disabled>Start a report <span aria-hidden="true">→</span></button>
        <p className="phase-note">Complaint reporting is coming in the next build phase.</p>
      </section>
      <footer className="service-status" role="status" aria-live="polite">
        <span className={`status-dot ${health}`} aria-hidden="true" />
        {health === "checking" ? "Connecting to NammaFix…" : health === "ok" ? "NammaFix service is online" : "NammaFix service is temporarily unavailable"}
      </footer>
    </main>
  );
}
