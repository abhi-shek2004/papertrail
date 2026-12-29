import Link from "next/link";
import { StageStory } from "@/components/landing/stage-story";
import { Logo } from "@/components/logo";
import { Tracker } from "@/components/tracker";
import { TrailCanvas } from "@/components/trail/trail-canvas";
import "./landing.css";

export default function LandingPage() {
  return (
    <div className="landing">
      <TrailCanvas />
      <header className="landing-nav">
        <Logo />
        <nav>
          <a href="#stages">The five stages</a>
          <a href="#hold">If it pauses</a>
          <Link href="/dashboard">Team dashboard</Link>
        </nav>
        <a href="#track" className="pill pill-dark">Track my order</a>
      </header>

      <main>
        <section className="hero" data-scene="0">
          <div className="hero-text">
            <h1>Your documents,<br />on one clear trail</h1>
            <p className="lead">
              Police certificates, apostilles and fingerprints for jobs and visas abroad. Follow yours from the day
              we receive your order to the day it reaches you.
            </p>
            <div className="buttons">
              <a href="#track" className="pill pill-light">
                Track my order <span className="disc" aria-hidden="true">↓</span>
              </a>
              <Link href="/dashboard" className="pill pill-dark">Team dashboard</Link>
            </div>
          </div>
          <div className="hero-knot" data-anchor />
        </section>

        <StageStory />

        <section id="hold" className="hold" data-scene="2">
          <div className="hold-text">
            <p className="marker marker-hold">On hold</p>
            <h2 className="headline">If your order pauses, it keeps its place</h2>
            <p className="lead">
              Sometimes a scan is hard to read or a form is missing. We pause the order, and your status page says so.
              Once it&apos;s sorted, your order carries on from the stage it left.
            </p>
          </div>
          <div className="hold-loop" data-anchor />
        </section>

        <section id="track" className="track-section" data-scene="3">
          <div className="seal" data-anchor />
          <Tracker heading="h2" />
        </section>
      </main>
    </div>
  );
}
