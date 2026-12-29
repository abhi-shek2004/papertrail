"use client";

import { useEffect, useRef, useState } from "react";
import { stageProgress } from "@/components/trail/stage-progress";
import { STAGE_WORDS } from "@/domain/customer-view";
import { STAGES } from "@/domain/order";
import { useScramble } from "./use-scramble";

/** Pinned while you scroll: the trail lights up one stage at a time. */
export function StageStory() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const { headline, detail } = STAGE_WORDS[STAGES[active]!];
  const shown = useScramble(headline);

  useEffect(() => {
    const update = () => setActive(Math.floor(Math.min(stageProgress(ref.current!) + 0.05, 4)));
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, []);

  return (
    <section ref={ref} id="stages" data-scene="1" className="story">
      <div className="story-pin">
        <h2 className="sr-only">The five stages of an order</h2>
        {/* Screen readers get the full list below, not text that changes as you scroll. */}
        <div className="story-text" aria-hidden="true">
          <p className="marker">Stage {active + 1} of {STAGES.length}</p>
          <p className="headline">{shown}</p>
          <p className="lead">{detail}</p>
        </div>
        <ol className="nodes" data-anchor>
          {STAGES.map((stage, index) => (
            <li key={stage} className={index < active ? "done" : index === active ? "current" : undefined}>
              <span className="node-label">{STAGE_WORDS[stage].step}</span>
              <span className="sr-only">: {STAGE_WORDS[stage].detail}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
