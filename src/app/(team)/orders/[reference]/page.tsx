import Link from "next/link";
import { notFound } from "next/navigation";
import { StageLabel, TimingBadge } from "@/components/badges";
import { formatDay } from "@/domain/dates";
import { possibleDuplicates } from "@/domain/duplicates";
import { dueDate, SERVICES, STAGE_LABELS, timing, type OrderStage } from "@/domain/order";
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

  return (
    <>
      <p><Link href="/">← All orders</Link></p>
      <h1>{order.reference} · {order.customerName}</h1>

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

      <OrderActions reference={order.reference} stage={order.stage} nextLabel={next && STAGE_LABELS[next]} />

      <h2>History</h2>
      <ul className="history">
        {events.map((event) => (
          <li key={event.id}>
            <strong>{describe(event)}</strong>
            {event.reason && <div>Reason: {event.reason}</div>}
            <div className="muted">{event.actor}, {formatMoment(event.at)}</div>
          </li>
        ))}
      </ul>
    </>
  );
}

function describe(event: { action: string; fromStage: string | null; toStage: string }) {
  const label = (stage: string | null) => STAGE_LABELS[stage as OrderStage];
  switch (event.action) {
    case "IMPORT": return `Loaded from the spreadsheet at "${label(event.toStage)}"`;
    case "HOLD": return `Put on hold from "${label(event.fromStage)}"`;
    case "RELEASE": return `Taken off hold, back to "${label(event.toStage)}"`;
    default: return `Moved from "${label(event.fromStage)}" to "${label(event.toStage)}"`;
  }
}
