import type { Order, OrderStage } from "@/domain/order";
import { applyAction, textOf, type Action } from "@/domain/transitions";
import type { Order as OrderRow } from "@/generated/prisma/client";
import { dayOf, now, today } from "./clock";
import { db } from "./db";

export class NotFoundError extends Error {}
/** Someone else moved the order after this person loaded the page. */
export class ConflictError extends Error {}

// SQLite stores stage and service as plain text. Both ways in (the import and
// applyAction) only produce valid values, so this one cast is safe.
const toOrder = (row: OrderRow) => row as Order;

export async function listOrders(): Promise<Order[]> {
  const rows = await db.order.findMany({ orderBy: { reference: "asc" } });
  return rows.map(toOrder);
}

export async function getOrderWithHistory(reference: string) {
  const row = await db.order.findUnique({
    where: { reference },
    include: { events: { orderBy: { id: "desc" } } },
  });
  if (!row) return null;
  const { events, ...order } = row;
  return { order: toOrder(order), events };
}

/** References of orders someone has chased today. */
export async function chasedToday(): Promise<Set<string>> {
  const twoDaysAgo = new Date(now().getTime() - 2 * 86_400_000);
  const chases = await db.orderEvent.findMany({
    where: { action: "CHASE", at: { gte: twoDaysAgo } },
    select: { orderReference: true, at: true },
  });
  return new Set(chases.filter(({ at }) => dayOf(at) === today()).map((chase) => chase.orderReference));
}

/** The team's latest changes, newest first. The first import isn't one. */
export async function recentChanges(limit: number) {
  return db.orderEvent.findMany({
    where: { action: { not: "IMPORT" } },
    include: { order: { select: { customerName: true } } },
    orderBy: { id: "desc" },
    take: limit,
  });
}

/** Finds an order only when the reference and the email belong together. */
export async function findCustomerOrder(reference: string, email: string): Promise<Order | null> {
  const row = await db.order.findFirst({
    where: { reference: reference.trim().toUpperCase(), email: email.trim().toLowerCase() },
  });
  return row && toOrder(row);
}

/**
 * Moves an order and records who did it, together or not at all.
 *
 * `expectedStage` is the stage the person saw when they clicked. Without it, a
 * double click or two people clicking "next stage" would move the order twice.
 */
export async function changeOrder(input: {
  reference: string;
  action: Action;
  actor: string;
  expectedStage: OrderStage;
}): Promise<Order> {
  const { reference, action, actor, expectedStage } = input;

  return db.$transaction(async (tx) => {
    const row = await tx.order.findUnique({ where: { reference } });
    if (!row) throw new NotFoundError(`There is no order ${reference}.`);
    const order = toOrder(row);

    const conflict = () => new ConflictError("Someone else has just changed this order. Reload to see where it is now.");
    if (order.stage !== expectedStage) throw conflict();

    const change = applyAction(order, action, today());

    // Checking the stage again in the update itself closes the gap between
    // reading the order and writing it.
    const { count } = await tx.order.updateMany({ where: { reference, stage: expectedStage }, data: change });
    if (count === 0) throw conflict();

    await tx.orderEvent.create({
      data: {
        orderReference: reference, action: action.type, fromStage: order.stage,
        toStage: change.stage, reason: textOf(action), actor, at: now(),
      },
    });
    return { ...order, ...change };
  });
}
