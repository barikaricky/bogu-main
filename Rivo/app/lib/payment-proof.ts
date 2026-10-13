import { createHmac, timingSafeEqual } from "node:crypto";
import { isPlanId, type PlanId } from "./plans";

const proofLifetimeSeconds = 60 * 60;

export function createPaymentProof(
  secret: string,
  planId: PlanId,
  reference: string,
  issuedAt: string,
): string {
  return createHmac("sha256", secret)
    .update(`${planId}.${reference}.${issuedAt}`)
    .digest("hex");
}

export function isValidPaymentProof(
  secret: string,
  planId: string,
  reference: string,
  issuedAt: string,
  signature: string,
): boolean {
  if (
    !secret ||
    !isPlanId(planId) ||
    !/^[\w.=-]{8,100}$/.test(reference) ||
    !/^\d{10}$/.test(issuedAt) ||
    !/^[a-f\d]{64}$/i.test(signature)
  ) {
    return false;
  }

  const issuedAtSeconds = Number(issuedAt);
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (
    !Number.isSafeInteger(issuedAtSeconds) ||
    issuedAtSeconds > nowSeconds ||
    nowSeconds - issuedAtSeconds > proofLifetimeSeconds
  ) {
    return false;
  }

  const expected = Buffer.from(
    createPaymentProof(secret, planId, reference, issuedAt),
    "hex",
  );
  const provided = Buffer.from(signature, "hex");

  return expected.length === provided.length && timingSafeEqual(expected, provided);
}
