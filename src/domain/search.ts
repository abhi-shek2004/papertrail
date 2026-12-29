import type { Order } from "./order";

/** Matches any part of the reference, name or email. An empty search matches everything. */
export function matchesSearch(order: Order, search: string): boolean {
  const wanted = search.trim().toLowerCase();
  return [order.reference, order.customerName, order.email].some((field) => field.toLowerCase().includes(wanted));
}
