import { addDays, addWorkingDays, type Day } from "./dates";
import { dueDate, type Order } from "./order";

export type DueBucket = { kind: "LATE" | "DAY" | "LATER"; day: Day | null; references: string[] };

/**
 * Open orders grouped by due date: everything late, then one group for each of
 * the next `days` working days starting today, then everything after that.
 * Due dates never fall on a weekend, so every order lands in one group.
 */
export function dueBuckets(orders: Order[], today: Day, days: number): DueBucket[] {
  // Counting from yesterday keeps today itself in the list on a weekday.
  const upcoming = Array.from({ length: days }, (_, index) => addWorkingDays(addDays(today, -1), index + 1));

  const late: DueBucket = { kind: "LATE", day: null, references: [] };
  const later: DueBucket = { kind: "LATER", day: null, references: [] };
  const byDay = new Map(upcoming.map((day): [Day, DueBucket] => [day, { kind: "DAY", day, references: [] }]));

  for (const order of orders) {
    if (order.stage === "DELIVERED") continue;
    const due = dueDate(order);
    const bucket = due < today ? late : (byDay.get(due) ?? later);
    bucket.references.push(order.reference);
  }
  return [late, ...byDay.values(), later];
}
