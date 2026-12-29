"use client";

import { useState } from "react";
import type { CustomerView } from "@/domain/customer-view";

const STEP_STATES = { done: "Done", current: "You are here", upcoming: "" };

export default function TrackPage() {
  const [view, setView] = useState<CustomerView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function lookUp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    setView(null);
    try {
      const response = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: form.get("reference"), email: form.get("email") }),
      });
      const body = await response.json();
      if (response.ok) setView(body);
      else setError(body.error);
    } catch {
      setError("Something went wrong on our side. Please try again in a moment.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="track">
      <h1>Where is my order?</h1>
      <form onSubmit={lookUp}>
        <label>
          Order reference
          <input name="reference" placeholder="PT-1234" required />
        </label>
        <label>
          Email you ordered with
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <button disabled={pending}>{pending ? "Checking…" : "Check my order"}</button>
      </form>

      {error && <p role="alert" className="error">{error}</p>}
      {view && (
        <section aria-live="polite">
          <p className="muted">{view.service}, order {view.reference}</p>
          <h2>{view.headline}</h2>
          <p>{view.detail}</p>
          <ol className="steps">
            {view.steps.map((step) => (
              <li key={step.label} className={step.state} aria-current={step.state === "current" ? "step" : undefined}>
                {step.label} <span className="muted">{STEP_STATES[step.state]}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}
