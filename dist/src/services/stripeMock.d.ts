interface StripeChargeResponse {
    chargeId: string;
    status: "succeeded" | "failed";
}
export declare function processPayment(orderId: string, amount: string, customerId: string): Promise<StripeChargeResponse>;
export {};
//# sourceMappingURL=stripeMock.d.ts.map