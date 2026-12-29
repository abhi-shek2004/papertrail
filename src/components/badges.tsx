import { STAGE_LABELS, type OrderStage, type Timing } from "@/domain/order";

const TIMING_LABELS: Record<Timing, string> = {
  LATE: "Late",
  AT_RISK: "At risk",
  ON_TRACK: "On track",
  DELIVERED: "Done",
};

export function TimingBadge({ timing }: { timing: Timing }) {
  return <span className={`badge ${timing.toLowerCase()}`}>{TIMING_LABELS[timing]}</span>;
}

export function StageLabel({ stage }: { stage: OrderStage }) {
  return stage === "ON_HOLD" ? <span className="badge on_hold">On hold</span> : STAGE_LABELS[stage];
}
