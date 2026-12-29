import Link from "next/link";
import { StageLabel, TimingBadge } from "@/components/badges";
import { formatDay } from "@/domain/dates";
import { possibleDuplicates } from "@/domain/duplicates";
import { dueDate, SERVICES, STAGE_LABELS, STAGES, timing, type Order, type OrderStage } from "@/domain/order";
import { today } from "@/server/clock";
import { listOrders } from "@/server/orders";

const STAGE_FILTERS: OrderStage[] = [...STAGES, "ON_HOLD"];
const TIMING_FILTERS = { LATE: "Late", AT_RISK: "At risk" } as const;
type TimingFilter = keyof typeof TIMING_FILTERS;
type Filters = { stage?: OrderStage; timing?: TimingFilter };

function hrefFor(filters: Filters) {
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value)).toString();
  return query ? `/?${query}` : "/";
}

export default async function OrdersPage({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const filters: Filters = {
    stage: STAGE_FILTERS.find((stage) => stage === params.stage),
    timing: (Object.keys(TIMING_FILTERS) as TimingFilter[]).find((key) => key === params.timing),
  };

  const day = today();
  const all = await listOrders();
  const matches = (order: Order, by: Filters) =>
    (!by.stage || order.stage === by.stage) && (!by.timing || timing(order, day) === by.timing);

  // Work still to do first, soonest due date at the top. Delivered orders last.
  const shown = all
    .filter((order) => matches(order, filters))
    .sort(
      (a, b) =>
        Number(a.stage === "DELIVERED") - Number(b.stage === "DELIVERED") || dueDate(a).localeCompare(dueDate(b)),
    );

  const chip = (label: string, target: Filters, active: boolean) => (
    <Link key={label} href={hrefFor(target)} className="chip" aria-current={active ? "true" : undefined}>
      {label} <span>{all.filter((order) => matches(order, target)).length}</span>
    </Link>
  );

  return (
    <>
      <h1>All orders</h1>
      <div className="filters" role="group" aria-label="Filter by time">
        {chip("Any time", { ...filters, timing: undefined }, !filters.timing)}
        {Object.entries(TIMING_FILTERS).map(([key, label]) =>
          chip(label, { ...filters, timing: key as TimingFilter }, filters.timing === key),
        )}
      </div>
      <div className="filters" role="group" aria-label="Filter by stage">
        {chip("Any stage", { ...filters, stage: undefined }, !filters.stage)}
        {STAGE_FILTERS.map((stage) => chip(STAGE_LABELS[stage], { ...filters, stage }, filters.stage === stage))}
      </div>

      {shown.length === 0 ? (
        <p>No orders match these filters.</p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr><th>Order</th><th>Service</th><th>Stage</th><th>Due</th><th>Status</th><th>Notes</th></tr>
            </thead>
            <tbody>
              {shown.map((order) => (
                <tr key={order.reference}>
                  <td>
                    <Link href={`/orders/${order.reference}`}>{order.reference}</Link>
                    <div className="muted">{order.customerName}</div>
                  </td>
                  <td>{SERVICES[order.service].label}</td>
                  <td>
                    <StageLabel stage={order.stage} />
                    <div className="muted">since {formatDay(order.stageSince)}</div>
                  </td>
                  <td>{formatDay(dueDate(order))}</td>
                  <td><TimingBadge timing={timing(order, day)} /></td>
                  <td className="notes"><Notes order={order} all={all} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Notes({ order, all }: { order: Order; all: Order[] }) {
  if (order.stage === "DELIVERED") return null;
  const duplicates = possibleDuplicates(order, all);
  return (
    <>
      {order.stage === "ON_HOLD" && <div>{order.holdReason ?? "No hold reason was recorded"}</div>}
      {order.neededBy && order.neededBy < dueDate(order) && (
        <div>Customer needs it by {formatDay(order.neededBy)}, before our due date</div>
      )}
      {duplicates.length > 0 && <div>Possible duplicate of {duplicates.map((o) => o.reference).join(", ")}</div>}
    </>
  );
}
