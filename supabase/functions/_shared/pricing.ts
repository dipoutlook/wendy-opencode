export type ProductType = "cake" | "pastry" | "snack_box";
export type FulfillmentMethod = "pickup" | "delivery";

export type PriceOption = {
  size: string;
  price_cents: number;
  serves?: number | null;
};

export type PricedProduct = {
  id: string;
  name: string;
  product_type: ProductType;
  price_options: PriceOption[];
  min_quantity: number;
  is_active: boolean;
};

export type DeliveryBand = {
  upto_km: number;
  fee_cents: number;
};

export class PricingError extends Error {
  readonly code: "invalid_input" | "product_unavailable" | "manual_quote";

  constructor(
    message: string,
    code: "invalid_input" | "product_unavailable" | "manual_quote" = "invalid_input",
  ) {
    super(message);
    this.name = "PricingError";
    this.code = code;
  }
}

const POSTGRES_INTEGER_MAX = 2_147_483_647;

function assertCents(value: number, label: string) {
  if (!Number.isSafeInteger(value) || value < 0 || value > POSTGRES_INTEGER_MAX) {
    throw new PricingError(`${label} must be a non-negative integer number of cents.`);
  }
}

export function getDeliveryFeeCents(distanceMeters: number, bands: DeliveryBand[]) {
  if (!Number.isSafeInteger(distanceMeters) || distanceMeters <= 0) {
    throw new PricingError("A valid server-calculated delivery distance is required.");
  }
  if (!Array.isArray(bands) || bands.length === 0) {
    throw new PricingError("Delivery pricing is not configured.");
  }

  const sortedBands = [...bands].sort((a, b) => a.upto_km - b.upto_km);
  let previousLimitMeters = 0;
  for (const band of sortedBands) {
    if (
      !Number.isSafeInteger(band.upto_km) ||
      band.upto_km <= previousLimitMeters / 1000 ||
      !Number.isSafeInteger(band.fee_cents) ||
      band.fee_cents < 0
    ) {
      throw new PricingError("Delivery pricing configuration is invalid.");
    }
    assertCents(band.fee_cents, "Delivery fee");
    const limitMeters = band.upto_km * 1000;
    if (distanceMeters <= limitMeters) return band.fee_cents;
    previousLimitMeters = limitMeters;
  }

  throw new PricingError(
    "This address is outside the automatic delivery area. Please contact us for a quote.",
    "manual_quote",
  );
}

export function calculateOrderAmounts(input: {
  product: PricedProduct;
  selectedOption: string;
  quantity: number;
  fulfillment: FulfillmentMethod;
  deliveryDistanceMeters?: number;
  deliveryBands?: DeliveryBand[];
  cakeDepositPercent?: number;
}) {
  const { product, selectedOption, quantity, fulfillment } = input;
  if (!product.is_active) {
    throw new PricingError("This product is not currently available.", "product_unavailable");
  }
  if (!Number.isSafeInteger(quantity) || quantity < product.min_quantity) {
    throw new PricingError(`Minimum quantity for this product is ${product.min_quantity}.`);
  }
  if (fulfillment !== "pickup" && fulfillment !== "delivery") {
    throw new PricingError("Choose pickup or delivery.");
  }
  const deliveryFeeCents =
    fulfillment === "delivery"
      ? getDeliveryFeeCents(input.deliveryDistanceMeters ?? 0, input.deliveryBands ?? [])
      : 0;

  const option = product.price_options.find((entry) => entry.size === selectedOption);
  if (!option) {
    throw new PricingError("The selected product option is unavailable.");
  }
  assertCents(option.price_cents, "Product price");
  if (option.price_cents === 0) {
    throw new PricingError("This product option requires a custom quote.", "product_unavailable");
  }

  const subtotalCents = option.price_cents * quantity;
  assertCents(subtotalCents, "Subtotal");
  const totalCents = subtotalCents + deliveryFeeCents;
  assertCents(totalCents, "Order total");

  const depositPercent = input.cakeDepositPercent ?? 70;
  if (!Number.isInteger(depositPercent) || depositPercent < 1 || depositPercent > 100) {
    throw new PricingError("Cake deposit policy is invalid.");
  }
  const isCake = product.product_type === "cake";
  const amountDueNowCents = isCake
    ? Math.floor((totalCents * depositPercent + 50) / 100)
    : totalCents;
  const balanceDueCents = totalCents - amountDueNowCents;

  return {
    unitPriceCents: option.price_cents,
    subtotalCents,
    deliveryFeeCents,
    totalCents,
    amountDueNowCents,
    balanceDueCents,
    balanceDueAt: isCake ? fulfillment : "none",
    paymentKind: isCake ? "deposit" : "full",
    selectedOption: option.size,
    quantity,
  } as const;
}
