import { NextResponse } from "next/server";
import { isPlanId, plans } from "../../../lib/plans";

type BusinessDetails = {
  businessName: string;
  category: string;
  city: string;
  phone: string;
  email: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readBusinessDetails(value: unknown): BusinessDetails | null {
  if (!isRecord(value)) {
    return null;
  }

  const { businessName, category, city, phone, email } = value;
  if (
    typeof businessName !== "string" ||
    typeof category !== "string" ||
    typeof city !== "string" ||
    typeof phone !== "string" ||
    typeof email !== "string"
  ) {
    return null;
  }

  const details = {
    businessName: businessName.trim(),
    category: category.trim(),
    city: city.trim(),
    phone: phone.trim(),
    email: email.trim().toLowerCase(),
  };

  if (
    details.businessName.length < 2 ||
    details.businessName.length > 120 ||
    details.category.length < 2 ||
    details.category.length > 80 ||
    details.city.length < 2 ||
    details.city.length > 80 ||
    details.phone.length < 7 ||
    details.phone.length > 32 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email) ||
    details.email.length > 254
  ) {
    return null;
  }

  return details;
}

export async function POST(request: Request) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json(
      { error: "Payments are not configured yet. Please contact RIVO support." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The checkout request was not valid JSON." },
      { status: 400 },
    );
  }

  if (!isRecord(body) || typeof body.planId !== "string" || !isPlanId(body.planId)) {
    return NextResponse.json(
      { error: "Choose a valid RIVO plan before continuing." },
      { status: 400 },
    );
  }

  const details = readBusinessDetails(body);
  if (!details) {
    return NextResponse.json(
      { error: "Check your business details and try again." },
      { status: 400 },
    );
  }

  const plan = plans[body.planId];
  const callbackUrl = new URL("/api/paystack/verify", request.url).toString();

  let paystackResponse: Response;
  try {
    paystackResponse = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: details.email,
        amount: String(plan.amount * 100),
        currency: "NGN",
        callback_url: callbackUrl,
        metadata: {
          planId: body.planId,
          businessName: details.businessName,
          category: details.category,
          city: details.city,
          phone: details.phone,
        },
      }),
      cache: "no-store",
    });
  } catch (error) {
    console.error("Could not connect to Paystack to initialize payment.", error);
    return NextResponse.json(
      { error: "We could not connect to Paystack. Please try again." },
      { status: 502 },
    );
  }

  let result: unknown;
  try {
    result = await paystackResponse.json();
  } catch (error) {
    console.error("Paystack returned an invalid initialization response.", error);
    return NextResponse.json(
      { error: "Paystack returned an invalid response. Please try again." },
      { status: 502 },
    );
  }

  if (
    !paystackResponse.ok ||
    !isRecord(result) ||
    result.status !== true ||
    !isRecord(result.data) ||
    typeof result.data.authorization_url !== "string" ||
    typeof result.data.reference !== "string"
  ) {
    console.error("Paystack did not initialize the transaction.", {
      status: paystackResponse.status,
      message:
        isRecord(result) && typeof result.message === "string"
          ? result.message
          : "Invalid Paystack response.",
    });
    return NextResponse.json(
      { error: "Paystack could not start your payment. Please try again." },
      { status: 502 },
    );
  }

  let authorizationUrl: URL;
  try {
    authorizationUrl = new URL(result.data.authorization_url);
  } catch {
    console.error("Paystack returned an invalid authorization URL.");
    return NextResponse.json(
      { error: "Paystack returned an invalid payment link. Please try again." },
      { status: 502 },
    );
  }

  if (authorizationUrl.origin !== "https://checkout.paystack.com") {
    console.error("Paystack returned an unexpected authorization URL origin.", {
      origin: authorizationUrl.origin,
    });
    return NextResponse.json(
      { error: "Paystack returned an invalid payment link. Please try again." },
      { status: 502 },
    );
  }

  return NextResponse.json({
    authorizationUrl: authorizationUrl.toString(),
  });
}
