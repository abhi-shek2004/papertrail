import Link from "next/link";
import { StageLabel, TimingBadge } from "@/components/badges";
import { DAILY_CAPACITY } from "@/config";
import { timing } from "@/domain/order";
import { pickOrders } from "@/domain/picks";
import { today } from "@/server/clock";
import { chasedToday, listOrders } from "@/server/orders";

export default async function TodayPage() {
  const day = today();
  const [orders, chased] = await Promise.all([listOrders(), chasedToday()]);
  const { picks, leftOut } = pickOrders(orders, day, { chasedToday: chased });

  return (
    <>
      <h1>Today&apos;s picks</h1>
      <p className="lead">
        Up to {DAILY_CAPACITY} orders, most useful first. Log a chase and that order drops off until tomorrow.
      </p>

      {picks.length === 0 && <p className="empty">Nothing needs you right now.</p>}
      <ol className="panel picks">
        {picks.map(({ order, todo, why, duplicates }) => (
          <li key={order.reference}>
            <div>
              <strong className="todo">{todo}</strong>
              <div>
                <Link href={`/orders/${order.reference}`}>{order.reference}</Link> {order.customerName}
              </div>
              {duplicates.map((other) => (
                <div key={other.reference} className="muted">
                  Check first: may be the same request as{" "}
                  <Link href={`/orders/${other.reference}`}>{other.reference}</Link>
                </div>
              ))}
            </div>
            <div className="why">
              <TimingBadge timing={timing(order, day)} />
              <div>{why}</div>
            </div>
          </li>
        ))}
      </ol>

      {leftOut.length > 0 && (
        <details>
          <summary>{leftOut.length} open orders not picked, and why</summary>
          <table>
            <tbody>
              {leftOut.map(({ order, why }) => (
                <tr key={order.reference}>
                  <td><Link href={`/orders/${order.reference}`}>{order.reference}</Link></td>
                  <td><StageLabel stage={order.stage} /></td>
                  <td>{why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </>
  );
}
