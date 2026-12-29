import { describe, expect, it } from "vitest";
import { STAGES } from "@/domain/order";
import { applyAction, RuleError } from "@/domain/transitions";
import { makeOrder, TODAY } from "./factory";

const held = makeOrder({ stage: "ON_HOLD", heldFrom: "SUBMITTED", holdReason: "Waiting" });

describe("moving an order", () => {
  it("goes one stage at a time, in order", () => {
    const visited = [];
    let order = makeOrder();
    while (order.stage !== "DELIVERED") {
      order = { ...order, ...applyAction(order, { type: "ADVANCE" }, TODAY) };
      visited.push(order.stage);
    }
    expect(visited).toEqual(STAGES.slice(1));
  });

  it("can hold from every stage except Delivered, and returns to the stage it left", () => {
    for (const stage of STAGES.slice(0, -1)) {
      const order = makeOrder({ stage });
      const onHold = { ...order, ...applyAction(order, { type: "HOLD", reason: " Bad scan " }, TODAY) };
      expect(onHold).toMatchObject({ stage: "ON_HOLD", heldFrom: stage, holdReason: "Bad scan" });
      expect(applyAction(onHold, { type: "RELEASE" }, TODAY))
        .toEqual({ stage, stageSince: TODAY, heldFrom: null, holdReason: null });
    }
  });

  it.each([
    ["advance a delivered order", makeOrder({ stage: "DELIVERED" }), { type: "ADVANCE" }],
    ["advance an order on hold", held, { type: "ADVANCE" }],
    ["hold a delivered order", makeOrder({ stage: "DELIVERED" }), { type: "HOLD", reason: "x" }],
    ["hold an order twice", held, { type: "HOLD", reason: "x" }],
    ["hold without a real reason", makeOrder(), { type: "HOLD", reason: "   " }],
    ["release an order that isn't on hold", makeOrder(), { type: "RELEASE" }],
    ["chase an order the team can move itself", makeOrder(), { type: "CHASE", note: "x" }],
    ["log a chase with no note", held, { type: "CHASE", note: " " }],
  ] as const)("refuses to %s", (_name, order, action) => {
    expect(() => applyAction(order, action, TODAY)).toThrow(RuleError);
  });

  it("logs a chase without changing the order", () => {
    expect({ ...held, ...applyAction(held, { type: "CHASE", note: "Rang the office" }, TODAY) }).toEqual(held);
  });
});
