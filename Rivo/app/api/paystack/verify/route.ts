import { NextResponse } from "next/server";
import { createPaymentProof } from "../../../lib/payment-proof";
import { isPlanId, plans } from "../../../lib/plans";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const reference = requestUrl.searchParams.get("reference");

  if (!reference || !/^[\w.=-]{8,100}$/.test(reference)) {
    return NextResponse.redirect(new URL("/checkout/payment-error", request.url));
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    console.error("Cannot verify Paystack payment: PAYSTACK_SECRET_KEY is not set.");
    return NextResponse.redirect(
      new URL("/checkout/payment-error?reason=verification-unavailable", request.url),
    );
  }

  let paystackResponse: Response;
  try {
    paystackResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${secretKey}` },
        cache: "no-store",
      },
    );
  } catch (error) {
    console.error("Could not connect to Paystack to verify payment.", error);
    return NextResponse.redirect(
      new URL("/checkout/payment-error?reason=verification-unavailable", request.url),
    );
  }

  let result: unknown;
  try {
    result = await paystackResponse.json();
  } catch (error) {
    console.error("Paystack returned an invalid payment verification response.", error);
    return NextResponse.redirect(
      new URL("/checkout/payment-error?reason=verification-unavailable", request.url),
    );
  }

  if (
    !paystackResponse.ok ||
    !isRecord(result) ||
    result.status !== true ||
    !isRecord(result.data) ||
    result.data.status !== "success" ||
    result.data.reference !== reference ||
    result.data.currency !== "NGN" ||
    !isRecord(result.data.metadata) ||
    typeof result.data.metadata.planId !== "string" ||
    !isPlanId(result.data.metadata.planId) ||
    result.data.amount !== plans[result.data.metadata.planId].amount * 100
  ) {
    console.error("Paystack payment verification failed.", {
      status: paystackResponse.status,
      message:
        isRecord(result) && typeof result.message === "string"
          ? result.message
          : "Transaction did not match the expected plan and amount.",
    });
    return NextResponse.redirect(
      new URL("/checkout/payment-error?reason=payment-not-verified", request.url),
    );
  }

  const planId = result.data.metadata.planId;
  const issuedAt = String(Math.floor(Date.now() / 1000));
  const signature = createPaymentProof(secretKey, planId, reference, issuedAt);
  const successUrl = new URL("/checkout/success", request.url);
  successUrl.searchParams.set("plan", planId);
  successUrl.searchParams.set("reference", reference);
  successUrl.searchParams.set("issuedAt", issuedAt);
  successUrl.searchParams.set("signature", signature);

  return NextResponse.redirect(successUrl);
}
