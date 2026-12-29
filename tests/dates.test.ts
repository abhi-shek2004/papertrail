import { describe, expect, it } from "vitest";
import { addWorkingDays, isDay, workingDaysBetween } from "@/domain/dates";
import { dueDate, timing } from "@/domain/order";
import { makeOrder, TODAY } from "./factory";

describe("working days", () => {
  it.each([
    ["2027-01-07", 3, "2027-01-12"], // Thursday, across a weekend
    ["2027-01-08", 3, "2027-01-13"], // Friday
    ["2027-01-02", 10, "2027-01-15"], // Saturday: day 1 is Monday
    ["2027-01-03", 1, "2027-01-04"], // Sunday
    ["2026-12-24", 10, "2027-01-07"], // across new year, holidays ignored
  ])("%s plus %i is %s", (start, count, expected) => {
    expect(addWorkingDays(start, count)).toBe(expected);
  });

  it("counts working days between two dates", () => {
    expect(workingDaysBetween("2027-01-08", "2027-01-11")).toBe(1);
    expect(workingDaysBetween("2027-01-11", "2027-01-08")).toBe(0);
  });

  it("rejects dates that don't exist", () => {
    expect(isDay("2027-02-30")).toBe(false);
    expect(isDay("2027-01-11")).toBe(true);
  });
});

describe("late and at risk", () => {
  const dueOn = (day: string) => {
    const receivedOn = { "2027-01-08": "2027-01-05", "2027-01-11": "2027-01-06", "2027-01-13": "2027-01-08", "2027-01-14": "2027-01-11" }[day]!;
    const order = makeOrder({ receivedOn });
    expect(dueDate(order)).toBe(day);
    return order;
  };

  it.each([
    ["2027-01-08", "LATE"],
    ["2027-01-11", "AT_RISK"], // due today is not late yet
    ["2027-01-13", "AT_RISK"], // exactly 2 working days away
    ["2027-01-14", "ON_TRACK"],
  ])("due %s is %s", (day, expected) => {
    expect(timing(dueOn(day), TODAY)).toBe(expected);
  });

  it("looks across the weekend: on Friday, an order due Tuesday is at risk", () => {
    expect(timing(makeOrder({ receivedOn: "2027-01-07" }), "2027-01-08")).toBe("AT_RISK");
  });

  it("never marks a delivered order late", () => {
    expect(timing({ ...dueOn("2027-01-08"), stage: "DELIVERED" }, TODAY)).toBe("DELIVERED");
  });

  it("keeps the clock running while an order is on hold", () => {
    const held = { ...dueOn("2027-01-08"), stage: "ON_HOLD", heldFrom: "RECEIVED" } as const;
    expect(timing(held, TODAY)).toBe("LATE");
  });
});
