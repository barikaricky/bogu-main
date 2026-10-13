import Link from "next/link";
import { formatNaira, isPlanId, plans } from "../lib/plans";
import styles from "./payment-result.module.css";

type PaymentResultProps = {
  successful: boolean;
  planId?: string;
};

export default function PaymentResult({
  successful,
  planId,
}: PaymentResultProps) {
  const plan = planId && isPlanId(planId) ? plans[planId] : null;

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <div
          className={`${styles.icon} ${successful ? styles.success : styles.failure}`}
          aria-hidden="true"
        >
          {successful ? "✓" : "!"}
        </div>
        <p className={styles.brand}>RIVO</p>
        <h1>
          {successful
            ? "Your payment is confirmed."
            : "Your payment is not confirmed yet."}
        </h1>
        <p className={styles.message}>
          {successful
            ? `Your ${plan?.name ?? "RIVO"} plan payment of ${formatNaira(plan?.amount ?? 0)} was verified by Paystack.`
            : "Paystack did not confirm a completed payment. Check your transaction status before retrying. If you were debited, please contact RIVO customer care."}
        </p>
        <div className={styles.actions}>
          {successful ? (
            <Link className={styles.primaryButton} href="/">
              Back to RIVO
            </Link>
          ) : plan ? (
            <Link
              className={styles.primaryButton}
              href={`/checkout?plan=${planId}`}
            >
              Return to checkout
            </Link>
          ) : (
            <Link className={styles.primaryButton} href="/#pricing">
              Choose a plan
            </Link>
          )}
          <Link className={styles.secondaryLink} href="/#contact">
            Contact customer care
          </Link>
        </div>
      </section>
    </main>
  );
}
