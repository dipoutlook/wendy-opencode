import assert from "node:assert/strict";
import test from "node:test";
import { calculateOrderAmounts, getDeliveryFeeCents, PricingError } from "./pricing.ts";

const deliveryBands = [
  { upto_km: 15, fee_cents: 2500 },
  { upto_km: 20, fee_cents: 3000 },
  { upto_km: 25, fee_cents: 3500 },
  { upto_km: 30, fee_cents: 4000 },
  { upto_km: 35, fee_cents: 4500 },
  { upto_km: 40, fee_cents: 5500 },
  { upto_km: 45, fee_cents: 6000 },
  { upto_km: 50, fee_cents: 6500 },
];

test("delivery fees use exact upper-bound bands and manual quote outside 50 km", () => {
  assert.equal(getDeliveryFeeCents(15_000, deliveryBands), 2500);
  assert.equal(getDeliveryFeeCents(15_001, deliveryBands), 3000);
  assert.equal(getDeliveryFeeCents(50_000, deliveryBands), 6500);
  assert.throws(
    () => getDeliveryFeeCents(50_001, deliveryBands),
    (error) => error instanceof PricingError && error.code === "manual_quote",
  );
});

test("cake deposit includes delivery and balance reconciles using integer half-up rounding", () => {
  const amounts = calculateOrderAmounts({
    product: {
      id: "cake-1",
      name: "Test cake",
      product_type: "cake",
      price_options: [{ size: "6 inch, 2 layers", price_cents: 16_999 }],
      min_quantity: 1,
      is_active: true,
    },
    selectedOption: "6 inch, 2 layers",
    quantity: 1,
    fulfillment: "delivery",
    deliveryDistanceMeters: 15_001,
    deliveryBands,
  });

  assert.equal(amounts.totalCents, 19_999);
  assert.equal(amounts.amountDueNowCents, 13_999);
  assert.equal(amounts.balanceDueCents, 6_000);
  assert.equal(amounts.amountDueNowCents + amounts.balanceDueCents, amounts.totalCents);
  assert.equal(amounts.balanceDueAt, "delivery");
});

test("stored option price is final and fixed add-on metadata is not charged twice", () => {
  const amounts = calculateOrderAmounts({
    product: {
      id: "wild-one",
      name: "Wild One Safari",
      product_type: "cake",
      price_options: [{ size: "6 inch, 2 layers", price_cents: 16_500 }],
      min_quantity: 1,
      is_active: true,
      modifiers: { add_cents: 3500 },
    },
    selectedOption: "6 inch, 2 layers",
    quantity: 1,
    fulfillment: "pickup",
  });

  assert.equal(amounts.subtotalCents, 16_500);
  assert.equal(amounts.amountDueNowCents, 11_550);
});

test("pastry and snack-box orders are paid in full", () => {
  const amounts = calculateOrderAmounts({
    product: {
      id: "snack-box",
      name: "Classic snack box",
      product_type: "snack_box",
      price_options: [{ size: "Box", price_cents: 1200 }],
      min_quantity: 20,
      is_active: true,
    },
    selectedOption: "Box",
    quantity: 20,
    fulfillment: "pickup",
  });

  assert.equal(amounts.totalCents, 24_000);
  assert.equal(amounts.amountDueNowCents, 24_000);
  assert.equal(amounts.balanceDueCents, 0);
  assert.equal(amounts.paymentKind, "full");
});

test("delivery cannot be priced without a trusted route distance and bands", () => {
  assert.throws(
    () =>
      calculateOrderAmounts({
        product: {
          id: "cake-1",
          name: "Test cake",
          product_type: "cake",
          price_options: [{ size: "6 inch, 2 layers", price_cents: 15_000 }],
          min_quantity: 1,
          is_active: true,
        },
        selectedOption: "6 inch, 2 layers",
        quantity: 1,
        fulfillment: "delivery",
      }),
    (error) => error instanceof PricingError && error.code === "invalid_input",
  );
});
