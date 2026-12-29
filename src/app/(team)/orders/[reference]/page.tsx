import Link from "next/link";
import { notFound } from "next/navigation";
import { StageLabel, TimingBadge } from "@/components/badges";
import { formatDay } from "@/domain/dates";
import { possibleDuplicates } from "@/domain/duplicates";
import { describeEvent } from "@/domain/history";
import { dueDate, isWaiting, progressStage, SERVICES, STAGE_LABELS, STAGES, timing } from "@/domain/order";
import { nextStage } from "@/domain/transitions";
import { formatMoment, today } from "@/server/clock";
import { getOrderWithHistory, listOrders } from "@/server/orders";
import { OrderActions } from "./order-actions";

export default async function OrderPage({ params }: PageProps<"/orders/[reference]">) {
  const found = await getOrderWithHistory((await params).reference);
  if (!found) notFound();
  const { order, events } = found;
  const duplicates = possibleDuplicates(order, await listOrders());
  const next = nextStage(order.stage);
  const reached = progressStage(order);
  const position = reached ? STAGES.indexOf(reached) : -1;

  return (
    <>
      <p><Link href="/orders">← All orders</Link></p>
      <h1>{order.reference}, {order.customerName}</h1>

      <ol className="trail-steps">
        {STAGES.map((stage, index) => {
          const state = index < position || order.stage === "DELIVERED" ? "done" : index === position ? "current" : "";
          const held = order.stage === "ON_HOLD" && index === position;
          return (
            <li key={stage} className={held ? "held" : state} aria-current={index === position ? "step" : undefined}>
              {STAGE_LABELS[stage]}
              {held && <span className="muted">On hold here</span>}
            </li>
          );
        })}
      </ol>

      <OrderActions
        reference={order.reference}
        stage={order.stage}
        nextLabel={next && STAGE_LABELS[next]}
        canChase={isWaiting(order.stage)}
      />

      <div className="columns">
        <section className="panel card">
          <h2>Details</h2>
          <dl>
            <dt>Stage</dt>
            <dd><StageLabel stage={order.stage} /> since {formatDay(order.stageSince)}</dd>
            {order.stage === "ON_HOLD" && (
              <>
                <dt>Hold reason</dt>
                <dd>{order.holdReason ?? "None was recorded. Find out why before taking it off hold."}</dd>
                <dt>Goes back to</dt>
                <dd>{order.heldFrom && STAGE_LABELS[order.heldFrom]}</dd>
              </>
            )}
            <dt>Due</dt>
            <dd>{formatDay(dueDate(order))} <TimingBadge timing={timing(order, today())} /></dd>
            <dt>Customer needs it by</dt>
            <dd>{order.neededBy ? formatDay(order.neededBy) : "Not given"}</dd>
            <dt>Service</dt>
            <dd>{SERVICES[order.service].label}, {SERVICES[order.service].targetWorkingDays} working days</dd>
            <dt>Received</dt>
            <dd>{formatDay(order.receivedOn)}</dd>
            <dt>Email</dt>
            <dd>{order.email}</dd>
            {duplicates.length > 0 && (
              <>
                <dt>Possible duplicate</dt>
                <dd>{duplicates.map((o) => <Link key={o.reference} href={`/orders/${o.reference}`}>{o.reference} </Link>)}</dd>
              </>
            )}
          </dl>
        </section>
        <section className="panel card">
          <h2>History</h2>
          <ul className="history">
            {events.map((event) => (
              <li key={event.id}>
                <div className="sentence">{describeEvent(event)}</div>
                {event.reason && <div className="note">{event.reason}</div>}
                <div className="muted">{event.actor}, {formatMoment(event.at)}</div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
