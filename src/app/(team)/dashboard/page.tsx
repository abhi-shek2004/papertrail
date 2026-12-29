import Link from "next/link";
import { describeEvent } from "@/domain/history";
import { STAGE_LABELS, STAGES, timing } from "@/domain/order";
import { pickOrders } from "@/domain/picks";
import { dueBuckets } from "@/domain/workload";
import { formatMoment, today } from "@/server/clock";
import { chasedToday, listOrders, recentChanges } from "@/server/orders";
import { DueChart } from "./due-chart";

const CHART_DAYS = 10;

export default async function DashboardPage() {
  const day = today();
  const [orders, changes, chased] = await Promise.all([listOrders(), recentChanges(5), chasedToday()]);
  const { picks } = pickOrders(orders, day, { chasedToday: chased });
  const first = picks[0];

  const held = orders.filter((order) => order.stage === "ON_HOLD").length;

  const figures = [
    { label: "Open orders", value: orders.filter((order) => order.stage !== "DELIVERED").length, href: "/orders" },
    { label: "Late", value: orders.filter((order) => timing(order, day) === "LATE").length, href: "/orders?timing=LATE" },
    { label: "At risk", value: orders.filter((order) => timing(order, day) === "AT_RISK").length, href: "/orders?timing=AT_RISK" },
    { label: "On hold", value: held, href: "/orders?stage=ON_HOLD" },
  ];

  return (
    <>
      <h1>Overview</h1>

      <ul className="figures">
        {figures.map(({ label, value, href }) => (
          <li key={label}>
            <Link href={href}><span>{label}</span> <strong>{value}</strong></Link>
          </li>
        ))}
      </ul>

      {first && (
        <section className="panel start-here">
          <div>
            <p className="muted">Start with</p>
            <p><strong>{first.todo}</strong> for <Link href={`/orders/${first.order.reference}`}>{first.order.reference}</Link></p>
          </div>
          <p className="muted">{first.why}</p>
          <Link href="/today" className="pill pill-light">
            See today&apos;s picks <span className="disc" aria-hidden="true">→</span>
          </Link>
        </section>
      )}

      <div className="columns">
        <section className="panel card">
          <h2>When open orders are due</h2>
          <DueChart buckets={dueBuckets(orders, day, CHART_DAYS)} today={day} />
        </section>

        <section className="panel card">
          <h2>Latest changes</h2>
          {changes.length === 0 ? (
            <p className="muted">Nothing has changed since the orders were loaded. Moves, holds and chases will show here.</p>
          ) : (
            <ul className="changes">
              {changes.map((change) => (
                <li key={change.id}>
                  <Link href={`/orders/${change.orderReference}`}>{change.orderReference}</Link> {describeEvent(change)}
                  <div className="muted">{change.actor}, {formatMoment(change.at)}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel card">
        <h2>Where every order is</h2>
        <ol className="pipeline">
          {STAGES.map((stage) => (
            <li key={stage}>
              <Link href={`/orders?stage=${stage}`}>
                <strong>{orders.filter((order) => order.stage === stage).length}</strong>
                <span>{STAGE_LABELS[stage]}</span>
              </Link>
            </li>
          ))}
        </ol>
        <p className="muted">Orders on hold aren't counted here. There {held === 1 ? "is 1" : `are ${held}`}.</p>
      </section>
    </>
  );
}
