import { toDecimal } from "../lib/decimal.js";
import { StripeMockError } from "../lib/errors.js";

interface StripeChargeResponse {
  chargeId: string;
  status: "succeeded" | "failed";
}

// Simulate random failures to test error handling
const SHOULD_FAIL_RATE = process.env.NODE_ENV === "test" ? 0 : 0.1;

export async function processPayment(
  orderId: string,
  amount: string,
  customerId: string,
): Promise<StripeChargeResponse> {
  // Idempotency: if same order+amount, return same charge (simulated)
  // We'll rely on the caller's idempotencyKey for true idempotency.

  // Simulate network delay
  await new Promise((resolve) =>
    setTimeout(resolve, 100 + Math.random() * 200),
  );

  // Simulate random decline
  if (Math.random() < SHOULD_FAIL_RATE) {
    throw new StripeMockError("CardDeclined");
  }

  // Simulate a successful charge
  return {
    chargeId: `ch_mock_${orderId}_${Date.now()}`,
    status: "succeeded",
  };
}
