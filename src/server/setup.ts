import { readdirSync, readFileSync } from "node:fs";
import { z } from "zod";
import { isDay } from "@/domain/dates";
import { SERVICES, STAGES, type Service } from "@/domain/order";
import { now } from "./clock";
import { db } from "./db";

const MIGRATIONS = "prisma/migrations";

const day = z.string().refine(isDay, "must be a real date, YYYY-MM-DD");

/**
 * Tidies what is safe to tidy (spaces, email case) and stops on anything that
 * would break the rules. A hold with no reason is let in, because the order is
 * real and hiding it would be worse. The screens point it out.
 */
const importedOrder = z
  .object({
    reference: z.string().trim().toUpperCase().min(1),
    customerName: z.string().trim().min(1),
    email: z.string().trim().toLowerCase().pipe(z.email()),
    service: z.enum(Object.keys(SERVICES) as [Service, ...Service[]]),
    receivedOn: day,
    stage: z.enum([...STAGES, "ON_HOLD"]),
    stageSince: day,
    neededBy: day.nullable(),
    heldFrom: z.enum(STAGES).exclude(["DELIVERED"]).nullable(),
    holdReason: z.string().trim().nullable(),
  })
  .refine((order) => (order.stage === "ON_HOLD") === (order.heldFrom !== null), {
    message: "heldFrom must be set when, and only when, the order is on hold",
  });

export function parseOrders(data: unknown) {
  return z.array(importedOrder).parse(data);
}

/** Runs the SQL migrations if the database is new. */
export async function createTables() {
  const existing = await db.$queryRaw<unknown[]>`SELECT 1 FROM sqlite_master WHERE name = 'Order'`;
  if (existing.length > 0) return;
  const folders = readdirSync(MIGRATIONS, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  for (const folder of folders.map((entry) => entry.name).sort()) {
    const sql = readFileSync(`${MIGRATIONS}/${folder}/migration.sql`, "utf8");
    for (const statement of sql.split(";").filter((part) => part.trim())) {
      await db.$executeRawUnsafe(statement);
    }
  }
}

/** Replaces everything in the database with the sample data. */
export async function importOrders(data: unknown) {
  const orders = parseOrders(data);
  const at = now();
  await db.$transaction([
    db.orderEvent.deleteMany(),
    db.order.deleteMany(),
    db.order.createMany({ data: orders }),
    db.orderEvent.createMany({
      data: orders.map((order) => ({
        orderReference: order.reference, action: "IMPORT", toStage: order.stage,
        reason: order.holdReason, actor: "Data import", at,
      })),
    }),
  ]);
  return orders.length;
}
