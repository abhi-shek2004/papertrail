import type { Day } from "./dates";
import { isWaiting, STAGE_LABELS, STAGES, type Order, type OrderStage, type Stage } from "./order";

export type Action =
  | { type: "ADVANCE" }
  | { type: "HOLD"; reason: string }
  | { type: "RELEASE" }
  | { type: "CHASE"; note: string };

/** The fields an action changes. */
export type StageChange = Pick<Order, "stage" | "stageSince" | "heldFrom" | "holdReason">;

/** Thrown when a move breaks the rules. The message is shown to the operations team. */
export class RuleError extends Error {}

export function nextStage(stage: OrderStage): Stage | null {
  if (stage === "ON_HOLD") return null;
  return STAGES[STAGES.indexOf(stage) + 1] ?? null;
}

/**
 * Every rule about moving an order lives here. It returns the change, or throws
 * a RuleError. The API always goes through it, so no screen can skip a rule.
 */
export function applyAction(order: Order, action: Action, today: Day): StageChange {
  switch (action.type) {
    case "ADVANCE": {
      if (order.stage === "ON_HOLD") {
        throw new RuleError("This order is on hold. Take it off hold before moving it on.");
      }
      const next = nextStage(order.stage);
      if (!next) throw new RuleError("This order is already delivered.");
      return { stage: next, stageSince: today, heldFrom: null, holdReason: null };
    }
    case "HOLD": {
      if (order.stage === "ON_HOLD") throw new RuleError("This order is already on hold.");
      if (order.stage === "DELIVERED") throw new RuleError("A delivered order can't be put on hold.");
      const reason = action.reason.trim();
      if (!reason) throw new RuleError("Give a reason for the hold.");
      return { stage: "ON_HOLD", stageSince: today, heldFrom: order.stage, holdReason: reason };
    }
    case "RELEASE": {
      if (order.stage !== "ON_HOLD") {
        throw new RuleError(`This order isn't on hold. It is at "${STAGE_LABELS[order.stage]}".`);
      }
      if (!order.heldFrom) throw new RuleError("We don't know which stage this order left.");
      return { stage: order.heldFrom, stageSince: today, heldFrom: null, holdReason: null };
    }
    case "CHASE": {
      // A chase changes nothing about the order. It is only written in the history.
      if (!isWaiting(order.stage)) {
        throw new RuleError("Nobody else is holding this order up, so there is no one to chase.");
      }
      if (!action.note.trim()) throw new RuleError("Say who you chased and what they said.");
      const { stage, stageSince, heldFrom, holdReason } = order;
      return { stage, stageSince, heldFrom, holdReason };
    }
  }
}

/** What the person typed, for the history: a hold's reason or a chase's note. */
export function textOf(action: Action): string | null {
  if (action.type === "HOLD") return action.reason.trim();
  if (action.type === "CHASE") return action.note.trim();
  return null;
}
