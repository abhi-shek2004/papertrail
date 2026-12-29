import Link from "next/link";
import { Logo } from "@/components/logo";
import { Tracker } from "@/components/tracker";
import { TrailCanvas } from "@/components/trail/trail-canvas";
import "../landing.css";

/** The lookup form on its own, for links in emails. */
export default function TrackPage() {
  return (
    <div className="landing">
      <TrailCanvas />
      <header className="landing-nav">
        <Link href="/" aria-label="PaperTrail home"><Logo /></Link>
      </header>
      <main>
        <section className="track-section" data-scene="3">
          <div className="seal" data-anchor />
          <Tracker heading="h1" />
        </section>
      </main>
    </div>
  );
}
