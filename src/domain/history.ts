import { STAGE_LABELS, type OrderStage } from "./order";

/** One line for the history, written to follow an order's reference. */
export function describeEvent(event: { action: string; fromStage: string | null; toStage: string }): string {
  const label = (stage: string | null) => STAGE_LABELS[stage as OrderStage];
  switch (event.action) {
    case "IMPORT": return `loaded from the spreadsheet at "${label(event.toStage)}"`;
    case "HOLD": return `put on hold from "${label(event.fromStage)}"`;
    case "RELEASE": return `taken off hold, back to "${label(event.toStage)}"`;
    case "CHASE": return `chased while at "${label(event.toStage)}"`;
    default: return `moved from "${label(event.fromStage)}" to "${label(event.toStage)}"`;
  }
}
