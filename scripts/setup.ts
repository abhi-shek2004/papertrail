import { readFileSync } from "node:fs";
import { db } from "@/server/db";
import { createTables, importOrders } from "@/server/setup";

// Safe to run every time the app starts: it only loads the sample data into an
// empty database, so your changes survive a restart. --reset starts again.
await createTables();
if (process.argv.includes("--reset") || (await db.order.count()) === 0) {
  const count = await importOrders(JSON.parse(readFileSync("data/orders.json", "utf8")));
  console.log(`Loaded ${count} sample orders.`);
}
await db.$disconnect();
