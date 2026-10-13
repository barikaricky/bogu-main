import { redirect } from "next/navigation";
import CheckoutForm from "./checkout-form";
import { isPlanId, plans } from "../lib/plans";

type CheckoutPageProps = {
  searchParams: Promise<{ plan?: string }>;
};

export default async function CheckoutPage({
  searchParams,
}: CheckoutPageProps) {
  const { plan: planId } = await searchParams;

  if (!planId || !isPlanId(planId)) {
    redirect("/#pricing");
  }

  return <CheckoutForm planId={planId} plan={plans[planId]} />;
}
