import Link from "next/link";
import { Logo } from "@/components/logo";
import { formatDay } from "@/domain/dates";
import { today } from "@/server/clock";
import { SideNav } from "./side-nav";
import "./team.css";

// Orders change all the time, so build every team page on request.
export const dynamic = "force-dynamic";

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="team">
      <aside className="sidebar">
        <Link href="/" className="home" aria-label="PaperTrail home"><Logo /></Link>
        <SideNav />
        <p className="muted today">Today is <br />{formatDay(today())}</p>
      </aside>
      <main>{children}</main>
    </div>
  );
}
