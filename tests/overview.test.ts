import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { matchesSearch } from "@/domain/search";
import { dueBuckets } from "@/domain/workload";
import { parseOrders } from "@/server/setup";
import { makeOrder, TODAY } from "./factory";

const sample = parseOrders(JSON.parse(readFileSync("data/orders.json", "utf8")));

describe("when orders are due", () => {
  it("counts every open order exactly once", () => {
    const buckets = dueBuckets(sample, TODAY, 5);
    expect(buckets.map(({ kind, day, references }) => [day ?? kind, references.length])).toEqual([
      ["LATE", 4],
      ["2027-01-11", 1],
      ["2027-01-12", 1],
      ["2027-01-13", 2],
      ["2027-01-14", 0],
      ["2027-01-15", 1],
      ["LATER", 2],
    ]);
  });

  it("starts on Monday when today is a Saturday", () => {
    expect(dueBuckets([], "2027-01-09", 2).map((bucket) => bucket.day)).toEqual([null, "2027-01-11", "2027-01-12", null]);
  });
});

it("searches the reference, name and email, whatever the case", () => {
  const order = makeOrder({ reference: "PT-1003", customerName: "Mei Tanaka", email: "mei@example.com" });
  for (const search of ["1003", " mei t", "MEI@", ""]) expect(matchesSearch(order, search)).toBe(true);
  expect(matchesSearch(order, "Asha")).toBe(false);
});
