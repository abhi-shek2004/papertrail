import { expect, it } from "vitest";
import { toCustomerView } from "@/domain/customer-view";
import { makeOrder, TODAY } from "./factory";

it("never shows a customer staff notes or personal details", () => {
  const order = makeOrder({
    stage: "ON_HOLD", heldFrom: "DOCS_CHECKED", holdReason: "Suspected fake passport", customerName: "Secret Name",
  });
  const view = toCustomerView(order, TODAY);
  expect(Object.keys(view).sort()).toEqual(["detail", "headline", "reference", "service", "steps"]);
  expect(JSON.stringify(view)).not.toMatch(/fake passport|Secret Name|test@example.com|ON_HOLD/);
  expect(view.steps.map((step) => step.state)).toEqual(["done", "current", "upcoming", "upcoming", "upcoming"]);
});

it("doesn't promise a date that has already passed", () => {
  const { detail } = toCustomerView(makeOrder({ receivedOn: "2027-01-04" }), TODAY);
  expect(detail).toContain("longer than we planned");
  expect(detail).not.toContain("2027");
});
