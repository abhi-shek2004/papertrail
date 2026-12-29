"use client";

import { useState } from "react";
import { STAGE_WORDS, type CustomerView } from "@/domain/customer-view";
import { STAGES } from "@/domain/order";

const STATE_TEXT = { done: "Done", current: "You are here", upcoming: "" };
const EMPTY_STEPS = STAGES.map((stage) => ({ label: STAGE_WORDS[stage].step, state: "upcoming" as const }));

/** The customer's lookup form, with their order's trail beside it. */
export function Tracker({ heading: Heading }: { heading: "h1" | "h2" }) {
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
    <div className="tracker panel">
      <form onSubmit={lookUp}>
        <Heading className="headline">Where is my order?</Heading>
        <label>
          Order reference
          <input name="reference" placeholder="PT-1234" autoCapitalize="characters" spellCheck={false} required />
        </label>
        <label>
          Email you ordered with
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <button className="pill pill-light" disabled={pending}>
          {pending ? "Checking…" : "Check my order"} <span className="disc" aria-hidden="true">→</span>
        </button>
        {error && <p role="alert" className="error">{error}</p>}
      </form>

      <div className="tracker-result" aria-live="polite">
        {view ? (
          <>
            <p className="muted">{view.service}, order {view.reference}</p>
            <h3>{view.headline}</h3>
            <p className="lead">{view.detail}</p>
          </>
        ) : (
          <p className="muted">Your order&apos;s progress will light up here.</p>
        )}
        <ol className="steps">
          {(view?.steps ?? EMPTY_STEPS).map((step) => (
            <li key={step.label} className={step.state} aria-current={step.state === "current" ? "step" : undefined}>
              {step.label} <span className="muted">{STATE_TEXT[step.state]}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
