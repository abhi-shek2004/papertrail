import { DAILY_CAPACITY } from "@/config";
import { formatDay, workingDaysBetween, type Day } from "./dates";
import { possibleDuplicates } from "./duplicates";
import { dueDate, isPressing, progressStage, STAGES, type Order, type OrderStage } from "./order";

export type Pick = { order: Order; deadline: Day; todo: string; why: string; duplicates: Order[] };
export type LeftOut = { order: Order; why: string };

/** What the team can do at each stage. "Waiting" means someone else has the next move. */
const NEXT_STEP: Record<Exclude<OrderStage, "DELIVERED">, { todo: string; waiting: boolean }> = {
  RECEIVED: { todo: "Check the documents", waiting: false },
  DOCS_CHECKED: { todo: "Submit the application", waiting: false },
  SUBMITTED: { todo: "Chase the issuing office", waiting: true },
  ISSUED: { todo: "Send the document to the customer", waiting: false },
  ON_HOLD: { todo: "Chase whatever is blocking it", waiting: true },
};

/** The day that matters: our target, or the customer's own date if that is sooner. */
export function deadlineOf(order: Order): Day {
  const due = dueDate(order);
  return order.neededBy && order.neededBy < due ? order.neededBy : due;
}

/**
 * Chooses the orders to work on today:
 *   1. pressing orders the team can move forward now
 *   2. pressing orders stuck with someone else, which need a chase
 *   3. other orders the team can move forward now
 * Within each group, the earliest deadline comes first. Orders that are waiting
 * on someone else and aren't pressing are left out, even if there is room.
 */
export function pickOrders(all: Order[], today: Day, capacity = DAILY_CAPACITY) {
  const ranked: (Pick & { group: number })[] = [];
  const leftOut: LeftOut[] = [];
  const covered = new Set<string>(); // duplicates already shown beside another order

  for (const order of all) {
    if (order.stage === "DELIVERED" || covered.has(order.reference)) continue;

    const { todo, waiting } = NEXT_STEP[order.stage];
    const deadline = deadlineOf(order);
    const pressing = isPressing(deadline, today);

    if (waiting && order.stageSince === today) {
      leftOut.push({ order, why: "Already dealt with today" });
      continue;
    }
    if (waiting && !pressing) {
      leftOut.push({ order, why: `Waiting on someone else, and not due until ${formatDay(deadline)}` });
      continue;
    }

    // Twins at the same stage are one job, so they share one of the 10 places.
    const duplicates = possibleDuplicates(order, all).filter((other) => other.stage === order.stage);
    duplicates.forEach((other) => covered.add(other.reference));

    const group = pressing ? (waiting ? 2 : 1) : 3;
    ranked.push({ order, deadline, todo, why: explain(order, deadline, today), duplicates, group });
  }

  ranked.sort(
    (a, b) =>
      a.group - b.group ||
      a.deadline.localeCompare(b.deadline) ||
      stepsLeft(a.order) - stepsLeft(b.order) || // finish what is nearly done
      a.order.reference.localeCompare(b.order.reference),
  );

  const picks: Pick[] = ranked.slice(0, capacity).map(({ group: _group, ...pick }) => pick);
  for (const { order } of ranked.slice(capacity)) {
    leftOut.push({ order, why: `Didn't fit in today's ${capacity}` });
  }
  return { picks, leftOut };
}

function stepsLeft(order: Order): number {
  const stage = progressStage(order);
  return stage ? STAGES.length - 1 - STAGES.indexOf(stage) : STAGES.length;
}

function explain(order: Order, deadline: Day, today: Day): string {
  const whose = deadline === dueDate(order) ? "Our target" : "The customer needs it";
  const plural = (days: number) => `${days} working day${days === 1 ? "" : "s"}`;
  if (deadline === today) return `${whose}: today`;
  if (deadline < today) return `${whose}: missed by ${plural(workingDaysBetween(deadline, today))}`;
  return `${whose}: in ${plural(workingDaysBetween(today, deadline))}`;
}
