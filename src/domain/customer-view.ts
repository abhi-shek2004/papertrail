import { formatDay, type Day } from "./dates";
import { dueDate, progressStage, SERVICES, STAGES, type Order, type Stage } from "./order";

/** Everything a customer may see. Anything not listed here never leaves the server. */
export type CustomerView = {
  reference: string;
  service: string;
  headline: string;
  detail: string;
  steps: { label: string; state: "done" | "current" | "upcoming" }[];
};

/** What customers read at each stage. The landing page tells its story with the same words. */
export const STAGE_WORDS: Record<Stage, { step: string; headline: string; detail: string }> = {
  RECEIVED: {
    step: "Order received",
    headline: "We have your order",
    detail: "Next, we'll check that your documents are complete.",
  },
  DOCS_CHECKED: {
    step: "Documents checked",
    headline: "Your documents are fine",
    detail: "Next, we'll send your application to the office that issues it.",
  },
  SUBMITTED: {
    step: "Application sent",
    headline: "Your application has been sent",
    detail: "We're waiting for the issuing office to finish its part.",
  },
  ISSUED: {
    step: "Document issued",
    headline: "Your document has been issued",
    detail: "Next, we'll send it to you.",
  },
  DELIVERED: {
    step: "Delivered",
    headline: "Your document has been delivered",
    detail: "Your order is complete.",
  },
};

export function toCustomerView(order: Order, today: Day): CustomerView {
  const reached = progressStage(order);
  const position = reached ? STAGES.indexOf(reached) : -1;
  return {
    reference: order.reference,
    service: SERVICES[order.service].label,
    ...message(order, today),
    steps: STAGES.map((stage, index) => ({
      label: STAGE_WORDS[stage].step,
      state: index < position || order.stage === "DELIVERED" ? "done" : index === position ? "current" : "upcoming",
    })),
  };
}

function message(order: Order, today: Day): Pick<CustomerView, "headline" | "detail"> {
  // The hold reason is a staff note written in free text, so we don't show it.
  if (order.stage === "ON_HOLD") {
    return {
      headline: "Your order is paused",
      detail: "Something needs sorting out before we can continue. If we've asked you for something, sending it to us will get your order moving again.",
    };
  }

  const { headline, detail } = STAGE_WORDS[order.stage];
  if (order.stage === "DELIVERED") return { headline, detail };

  const due = dueDate(order);
  const timing =
    due < today
      ? "This is taking longer than we planned, and we're sorry about that."
      : `We aim to finish your order by ${formatDay(due)}.`;
  return { headline, detail: `${detail} ${timing}` };
}
