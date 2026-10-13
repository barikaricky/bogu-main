import { redirect } from "next/navigation";
import { isPlanId } from "../../lib/plans";
import { isValidPaymentProof } from "../../lib/payment-proof";

type SuccessPageProps = {
  searchParams: Promise<{
    plan?: string;
    reference?: string;
    issuedAt?: string;
    signature?: string;
  }>;
};

export default async function SuccessPage({ searchParams }: SuccessPageProps) {
  const { plan, reference, issuedAt, signature } = await searchParams;
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (
    !secretKey ||
    !plan ||
    !reference ||
    !issuedAt ||
    !signature ||
    !isPlanId(plan) ||
    !isValidPaymentProof(secretKey, plan, reference, issuedAt, signature)
  ) {
    redirect("/");
  }

  redirect("/dashboard");
}
