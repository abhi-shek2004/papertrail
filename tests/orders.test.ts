import { readFileSync } from "node:fs";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/orders/[reference]/actions/route";
import { dueDate, timing } from "@/domain/order";
import { changeOrder, chasedToday, ConflictError, findCustomerOrder, getOrderWithHistory, listOrders } from "@/server/orders";
import { createTables, importOrders, parseOrders } from "@/server/setup";
import { makeOrder, TODAY } from "./factory";

const sample = JSON.parse(readFileSync("data/orders.json", "utf8"));

beforeAll(createTables);
beforeEach(async () => void (await importOrders(sample)));

const call = (reference: string, body: unknown) =>
  POST(new Request("http://test", { method: "POST", body: JSON.stringify(body) }), {
    params: Promise.resolve({ reference }),
  });

describe("sample data", () => {
  it("gets the due date and timing worked out by hand for every order", async () => {
    const actual = (await listOrders()).map((o) => [o.reference, dueDate(o), timing(o, TODAY)]);
    expect(actual).toEqual([
      ["PT-1001", "2027-01-07", "LATE"],
      ["PT-1002", "2027-01-11", "AT_RISK"],
      ["PT-1003", "2027-01-12", "AT_RISK"],
      ["PT-1004", "2027-01-18", "ON_TRACK"],
      ["PT-1005", "2026-12-30", "DELIVERED"],
      ["PT-1006", "2027-01-15", "ON_TRACK"],
      ["PT-1007", "2027-01-13", "AT_RISK"],
      ["PT-1008", "2027-01-13", "AT_RISK"],
      ["PT-1009", "2027-01-06", "LATE"],
      ["PT-1010", "2027-01-08", "LATE"],
      ["PT-1011", "2027-01-22", "ON_TRACK"],
      ["PT-1012", "2027-01-08", "LATE"],
    ]);
  });

  it("refuses an order that is on hold without the stage it left", () => {
    expect(() => parseOrders([makeOrder({ stage: "ON_HOLD" })])).toThrow(/heldFrom/);
  });
});

describe("changing an order through the API", () => {
  it("moves the order and records what changed, when and who did it", async () => {
    const response = await call("PT-1007", { action: { type: "ADVANCE" }, actor: " Ravi ", expectedStage: "RECEIVED" });
    expect(response.status).toBe(200);

    const { order, events } = (await getOrderWithHistory("PT-1007"))!;
    expect(order).toMatchObject({ stage: "DOCS_CHECKED", stageSince: TODAY });
    expect(events[0]).toMatchObject({ action: "ADVANCE", fromStage: "RECEIVED", toStage: "DOCS_CHECKED", actor: "Ravi" });
    expect(events).toHaveLength(2); // the import, then this
  });

  it("records a chase and leaves the order where it is", async () => {
    const before = (await getOrderWithHistory("PT-1009"))!.order;
    const response = await call("PT-1009", {
      action: { type: "CHASE", note: "Emailed Owen for a new scan" }, actor: "Ravi", expectedStage: "ON_HOLD",
    });
    expect(response.status).toBe(200);

    const { order, events } = (await getOrderWithHistory("PT-1009"))!;
    expect(order).toEqual(before);
    expect(events[0]).toMatchObject({ action: "CHASE", reason: "Emailed Owen for a new scan", actor: "Ravi" });
    expect(await chasedToday()).toEqual(new Set(["PT-1009"]));
  });

  it.each([
    [422, "PT-1005", { action: { type: "ADVANCE" }, actor: "R", expectedStage: "DELIVERED" }],
    [422, "PT-1004", { action: { type: "ADVANCE" }, actor: "R", expectedStage: "ON_HOLD" }],
    [422, "PT-1007", { action: { type: "HOLD", reason: " " }, actor: "R", expectedStage: "RECEIVED" }],
    [400, "PT-1007", { action: { type: "HOLD" }, actor: "R", expectedStage: "RECEIVED" }],
    [400, "PT-1007", { action: { type: "ADVANCE" }, actor: " ", expectedStage: "RECEIVED" }],
    [400, "PT-1007", { action: { type: "SET_STAGE", stage: "DELIVERED" }, actor: "R", expectedStage: "RECEIVED" }],
    [404, "PT-9999", { action: { type: "ADVANCE" }, actor: "R", expectedStage: "RECEIVED" }],
  ])("answers %i and changes nothing: %s %j", async (status, reference, body) => {
    const before = await listOrders();
    expect((await call(reference, body)).status).toBe(status);
    expect(await listOrders()).toEqual(before);
  });

  it("moves the order once when two people click at the same moment", async () => {
    const click = (actor: string) =>
      changeOrder({ reference: "PT-1007", action: { type: "ADVANCE" }, actor, expectedStage: "RECEIVED" });
    const results = await Promise.allSettled([click("Ravi"), click("Anna")]);

    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")?.reason).toBeInstanceOf(ConflictError);
    expect((await getOrderWithHistory("PT-1007"))!.order.stage).toBe("DOCS_CHECKED");
  });
});

describe("customer lookup", () => {
  it("forgives case and spaces, on both sides", async () => {
    expect((await findCustomerOrder(" pt-1003", "MEI.tanaka@example.com "))?.reference).toBe("PT-1003");
  });

  it("finds nothing when the email belongs to someone else", async () => {
    expect(await findCustomerOrder("PT-1003", "asha.menon@example.com")).toBeNull();
  });
});
