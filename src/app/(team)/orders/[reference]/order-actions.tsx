"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { OrderStage } from "@/domain/order";
import type { Action } from "@/domain/transitions";

const NAME_KEY = "papertrail.name";

type Props = { reference: string; stage: OrderStage; nextLabel: string | null; canChase: boolean };

export function OrderActions({ reference, stage, nextLabel, canChase }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [message, setMessage] = useState<{ kind: "error" | "saved"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  // Remember the name between orders. Storage can be blocked, which is fine.
  useEffect(() => {
    try { setName(localStorage.getItem(NAME_KEY) ?? ""); } catch {}
  }, []);

  if (stage === "DELIVERED") return <p className="lead">This order is complete.</p>;

  function send(action: Action, saved: string, form?: HTMLFormElement) {
    setMessage(null);
    startTransition(async () => {
      try {
        const response = await fetch(`/api/orders/${reference}/actions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, actor: name, expectedStage: stage }),
        });
        if (!response.ok) {
          const body = await response.json().catch(() => null);
          return setMessage({ kind: "error", text: body?.error ?? "Something went wrong. Nothing was changed." });
        }
        try { localStorage.setItem(NAME_KEY, name); } catch {}
        form?.reset();
        setMessage({ kind: "saved", text: saved });
        router.refresh();
      } catch {
        setMessage({ kind: "error", text: "Couldn't reach the server. Reload to check whether the change was saved." });
      }
    });
  }

  return (
    <section className="panel actions" aria-label="Change this order">
      <label>
        Your name
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} autoComplete="name" />
      </label>

      {stage === "ON_HOLD" ? (
        <button className="pill pill-light" disabled={pending} onClick={() => send({ type: "RELEASE" }, "Taken off hold.")}>
          Take off hold
        </button>
      ) : (
        <button className="pill pill-light" disabled={pending} onClick={() => send({ type: "ADVANCE" }, `Moved to ${nextLabel}.`)}>
          Move to {nextLabel}
        </button>
      )}

      {canChase && (
        <NoteForm
          label="Who did you chase, and what did they say?" button="Log a chase" pending={pending}
          onSend={(note, form) => send({ type: "CHASE", note }, "Chase logged. It's off today's picks.", form)}
        />
      )}
      {stage !== "ON_HOLD" && (
        <NoteForm
          label="Reason for hold" button="Put on hold" pending={pending}
          onSend={(reason, form) => send({ type: "HOLD", reason }, "Put on hold.", form)}
        />
      )}
      <p role="status" className={message?.kind}>{message?.text}</p>
    </section>
  );
}

function NoteForm(props: {
  label: string;
  button: string;
  pending: boolean;
  onSend: (text: string, form: HTMLFormElement) => void;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        props.onSend(String(new FormData(event.currentTarget).get("text")), event.currentTarget);
      }}
    >
      <label>
        {props.label}
        <input name="text" maxLength={500} />
      </label>
      <button className="pill pill-dark" disabled={props.pending}>{props.button}</button>
    </form>
  );
}
