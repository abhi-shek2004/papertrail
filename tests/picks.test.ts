import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pickOrders } from "@/domain/picks";
import { parseOrders } from "@/server/setup";
import { makeOrder, TODAY } from "./factory";

const references = (items: { order: { reference: string } }[]) => items.map((item) => item.order.reference);
const sample = parseOrders(JSON.parse(readFileSync("data/orders.json", "utf8")));

describe("today's picks", () => {
  it("orders the sample data sensibly and explains what it left out", () => {
    const { picks, leftOut } = pickOrders(sample, TODAY);
    expect(references(picks)).toEqual([
      "PT-1010", "PT-1012", // late, and the team can act
      "PT-1002", // due today
      "PT-1003", "PT-1007", // tomorrow (PT-1008 shares PT-1007's place)
      "PT-1009", "PT-1001", // late, but stuck with someone else
      "PT-1011", // not pressing yet, but it can move
    ]);
    expect(references(leftOut)).toEqual(["PT-1004", "PT-1006"]);
  });

  it("uses the customer's date when it is sooner than ours", () => {
    const longTarget = { service: "POLICE_CERT", receivedOn: "2027-01-08" } as const;
    const { picks } = pickOrders(
      [makeOrder({ reference: "A", ...longTarget, email: "a@x.com" }),
       makeOrder({ reference: "B", ...longTarget, email: "b@x.com", neededBy: "2027-01-12" })],
      TODAY,
    );
    expect(references(picks)).toEqual(["B", "A"]);
    expect(picks[0]!.why).toBe("The customer needs it: in 1 working day");
  });

  it("gives possible duplicates one place between them", () => {
    const { picks } = pickOrders([makeOrder({ reference: "A" }), makeOrder({ reference: "B" })], TODAY);
    expect(references(picks)).toEqual(["A"]);
    expect(picks[0]!.duplicates.map((order) => order.reference)).toEqual(["B"]);
  });

  it("never picks more than there is time for, and says what didn't fit", () => {
    const many = Array.from({ length: 40 }, (_, i) => makeOrder({ reference: `PT-${i}`, email: `${i}@x.com` }));
    const { picks, leftOut } = pickOrders(many, TODAY);
    expect(picks).toHaveLength(10);
    expect(leftOut).toHaveLength(30);
  });

  it("doesn't ask her to chase an order she submitted today", () => {
    const { picks } = pickOrders([makeOrder({ stage: "SUBMITTED", stageSince: TODAY })], TODAY);
    expect(picks).toEqual([]);
  });

  it("drops an order once it has been chased today", () => {
    const { picks, leftOut } = pickOrders(sample, TODAY, { chasedToday: new Set(["PT-1001"]) });
    expect(references(picks)).not.toContain("PT-1001");
    expect(leftOut).toContainEqual(expect.objectContaining({ why: "Already dealt with today" }));
  });
});
