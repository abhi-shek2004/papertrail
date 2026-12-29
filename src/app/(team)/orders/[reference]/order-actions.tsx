"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { OrderStage } from "@/domain/order";
import type { Action } from "@/domain/transitions";

const NAME_KEY = "papertrail.name";

type Props = { reference: string; stage: OrderStage; nextLabel: string | null };

export function OrderActions({ reference, stage, nextLabel }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Remember the name between orders. Storage can be blocked, which is fine.
  useEffect(() => {
    try { setName(localStorage.getItem(NAME_KEY) ?? ""); } catch {}
  }, []);

  if (stage === "DELIVERED") return <p>This order is complete.</p>;

  function send(action: Action) {
    setError(null);
    startTransition(async () => {
      try {
        const response = await fetch(`/api/orders/${reference}/actions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, actor: name, expectedStage: stage }),
        });
        if (!response.ok) {
          const body = await response.json().catch(() => null);
          return setError(body?.error ?? "Something went wrong. Nothing was changed.");
        }
        try { localStorage.setItem(NAME_KEY, name); } catch {}
        setReason("");
        router.refresh();
      } catch {
        setError("Couldn't reach the server. Reload to check whether the change was saved.");
      }
    });
  }

  return (
    <section className="actions">
      <label>
        Your name
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} autoComplete="name" />
      </label>

      {stage === "ON_HOLD" ? (
        <button disabled={pending} onClick={() => send({ type: "RELEASE" })}>Take off hold</button>
      ) : (
        <>
          <button disabled={pending} onClick={() => send({ type: "ADVANCE" })}>Move to {nextLabel}</button>
          <form onSubmit={(event) => { event.preventDefault(); send({ type: "HOLD", reason }); }}>
            <label>
              Reason for hold
              <input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} />
            </label>
            <button className="secondary" disabled={pending}>Put on hold</button>
          </form>
        </>
      )}
      {error && <p role="alert" className="error">{error}</p>}
    </section>
  );
}
