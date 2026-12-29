import Link from "next/link";
import { formatDay } from "@/domain/dates";
import { today } from "@/server/clock";

// Orders change all the time, so build every team page on request.
export const dynamic = "force-dynamic";

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="topbar">
        <strong>PaperTrail</strong>
        <nav>
          <Link href="/">All orders</Link>
          <Link href="/today">Today&apos;s picks</Link>
          <Link href="/track">Customer page</Link>
        </nav>
        <span className="muted">Today is {formatDay(today())}</span>
      </header>
      <main>{children}</main>
    </>
  );
}
