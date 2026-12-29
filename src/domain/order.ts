import { AT_RISK_WORKING_DAYS } from "@/config";
import { addWorkingDays, type Day } from "./dates";

export const STAGES = ["RECEIVED", "DOCS_CHECKED", "SUBMITTED", "ISSUED", "DELIVERED"] as const;
export type Stage = (typeof STAGES)[number];
export type OrderStage = Stage | "ON_HOLD";

export const STAGE_LABELS: Record<OrderStage, string> = {
  RECEIVED: "Received",
  DOCS_CHECKED: "Documents checked",
  SUBMITTED: "Submitted",
  ISSUED: "Issued",
  DELIVERED: "Delivered",
  ON_HOLD: "On hold",
};

export const SERVICES = {
  POLICE_CERT: { label: "Police certificate", targetWorkingDays: 10 },
  APOSTILLE: { label: "Apostille", targetWorkingDays: 7 },
  FINGERPRINT: { label: "Fingerprinting", targetWorkingDays: 3 },
} as const;
export type Service = keyof typeof SERVICES;

export type Order = {
  reference: string;
  customerName: string;
  email: string;
  service: Service;
  receivedOn: Day;
  stage: OrderStage;
  /** The day the order entered its current stage. */
  stageSince: Day;
  /** The day the customer says they need the document. */
  neededBy: Day | null;
  /** Set only while on hold: the stage to go back to. */
  heldFrom: Stage | null;
  holdReason: string | null;
};

export type Timing = "LATE" | "AT_RISK" | "ON_TRACK" | "DELIVERED";

export function dueDate(order: Pick<Order, "service" | "receivedOn">): Day {
  return addWorkingDays(order.receivedOn, SERVICES[order.service].targetWorkingDays);
}

/** True when a deadline is today, already past, or within the at-risk window. */
export function isPressing(deadline: Day, today: Day): boolean {
  return deadline <= addWorkingDays(today, AT_RISK_WORKING_DAYS);
}

/** On-hold orders are judged like any other: a hold does not stop the clock. */
export function timing(order: Order, today: Day): Timing {
  if (order.stage === "DELIVERED") return "DELIVERED";
  const due = dueDate(order);
  if (due < today) return "LATE";
  return isPressing(due, today) ? "AT_RISK" : "ON_TRACK";
}

/** True when someone outside the team has the next move, so all we can do is chase. */
export function isWaiting(stage: OrderStage): boolean {
  return stage === "SUBMITTED" || stage === "ON_HOLD";
}

/** The stage reached so far, looking through a hold. Null if a held order lost its stage. */
export function progressStage(order: Order): Stage | null {
  return order.stage === "ON_HOLD" ? order.heldFrom : order.stage;
}
