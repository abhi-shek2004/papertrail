import type { Order } from "./order";

/**
 * Open orders that look like the same request entered twice: same customer,
 * service and day. We only point them out. Two family members can share an
 * email, so a person should decide.
 */
export function possibleDuplicates(order: Order, all: Order[]): Order[] {
  return all.filter(
    (other) =>
      other.reference !== order.reference &&
      other.stage !== "DELIVERED" &&
      order.stage !== "DELIVERED" &&
      other.email === order.email &&
      other.service === order.service &&
      other.receivedOn === order.receivedOn,
  );
}
