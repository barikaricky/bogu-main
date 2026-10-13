"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import type { PlanId } from "../lib/plans";
import { formatNaira } from "../lib/plans";
import styles from "./checkout.module.css";

type Plan = {
  name: string;
  amount: number;
  features: readonly string[];
};

type BusinessDetails = {
  ownerName: string;
  businessName: string;
  category: string;
  city: string;
  phone: string;
  email: string;
};

type CheckoutFormProps = {
  planId: PlanId;
  plan: Plan;
};

const initialDetails: BusinessDetails = {
  ownerName: "",
  businessName: "",
  category: "",
  city: "",
  phone: "",
  email: "",
};

export default function CheckoutForm({ planId, plan }: CheckoutFormProps) {
  const [step, setStep] = useState<"details" | "review">("details");
  const [details, setDetails] = useState(initialDetails);
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState("");

  function reviewDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    setDetails({
      ownerName: String(form.get("ownerName") ?? "").trim(),
      businessName: String(form.get("businessName") ?? "").trim(),
      category: String(form.get("category") ?? "").trim(),
      city: String(form.get("city") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
    });
    setError("");
    setStep("review");
  }

  async function payWithPaystack() {
    setIsPaying(true);
    setError("");

    try {
      const response = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          businessName: details.businessName,
          category: details.category,
          city: details.city,
          phone: details.phone,
          email: details.email,
        }),
      });
      const result: unknown = await response.json();

      if (
        !response.ok ||
        typeof result !== "object" ||
        result === null ||
        !("authorizationUrl" in result) ||
        typeof result.authorizationUrl !== "string"
      ) {
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "We could not start your payment. Please try again.";
        throw new Error(message);
      }

      window.sessionStorage.setItem("rivo-customer-name", details.ownerName);
      window.location.assign(result.authorizationUrl);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "We could not start your payment. Please try again.",
      );
      setIsPaying(false);
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.brand} href="/" aria-label="RIVO home">
            <svg viewBox="10 6 84 88" width="36" height="38" aria-hidden="true">
              <path
                fillRule="evenodd"
                fill="#4169E1"
                d="M12 8H62L88 34V50L68 70H36V92H12ZM36 28H62L68 34V44L62 50H36Z"
              />
              <path fill="#4169E1" d="M54 76H78L92 92H68Z" />
              <path fill="#F5D547" d="M72 8H88V24Z" />
            </svg>
            <span>RIVO</span>
          </Link>
          <span className={styles.secureLabel}>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            Secure checkout
          </span>
        </div>
      </header>

      <div className={styles.container}>
        <ol className={styles.steps} aria-label="Checkout progress">
          <li className={styles.completedStep}>
            <span className={styles.stepNumber} aria-hidden="true">
              ✓
            </span>
            <span>Choose plan</span>
          </li>
          <li className={step === "details" ? styles.activeStep : styles.completedStep}>
            <span className={styles.stepNumber} aria-hidden="true">
              {step === "review" ? "✓" : "2"}
            </span>
            <span>Your details</span>
          </li>
          <li className={step === "review" ? styles.activeStep : ""}>
            <span className={styles.stepNumber} aria-hidden="true">
              3
            </span>
            <span>Payment</span>
          </li>
          <li>
            <span className={styles.stepNumber} aria-hidden="true">
              4
            </span>
            <span>Go live</span>
          </li>
        </ol>

        <div className={styles.intro}>
          <h1>
            {step === "details"
              ? "Almost there. Set up your profile."
              : "Review your details."}
          </h1>
          <p>
            {step === "details"
              ? "Tell us about your business and we will get you found on RIVO."
              : "Make sure everything looks right before continuing to Paystack."}
          </p>
        </div>

        <div className={styles.columns}>
          <section className={styles.formCard} aria-label="Business setup">
            {step === "details" ? (
              <form className={styles.form} onSubmit={reviewDetails}>
                <h2>Your business</h2>
                <div className={styles.fieldGrid}>
                  <label className={`${styles.field} ${styles.fullWidth}`}>
                    Your name
                    <input
                      autoComplete="name"
                      name="ownerName"
                      placeholder="e.g. Adaeze Nwosu"
                      required
                      maxLength={120}
                      value={details.ownerName}
                      onChange={(event) =>
                        setDetails({ ...details, ownerName: event.target.value })
                      }
                    />
                  </label>
                  <label className={styles.field}>
                    Business name
                    <input
                      autoComplete="organization"
                      name="businessName"
                      placeholder="e.g. Greenleaf Pharmacy"
                      required
                      maxLength={120}
                      value={details.businessName}
                      onChange={(event) =>
                        setDetails({ ...details, businessName: event.target.value })
                      }
                    />
                  </label>
                  <label className={styles.field}>
                    Category
                    <input
                      name="category"
                      placeholder="e.g. Pharmacy"
                      required
                      maxLength={80}
                      value={details.category}
                      onChange={(event) =>
                        setDetails({ ...details, category: event.target.value })
                      }
                    />
                  </label>
                  <label className={styles.field}>
                    City
                    <input
                      autoComplete="address-level2"
                      name="city"
                      placeholder="e.g. Port Harcourt"
                      required
                      maxLength={80}
                      value={details.city}
                      onChange={(event) =>
                        setDetails({ ...details, city: event.target.value })
                      }
                    />
                  </label>
                  <label className={styles.field}>
                    Phone number
                    <input
                      autoComplete="tel"
                      name="phone"
                      type="tel"
                      placeholder="e.g. 080 0000 0000"
                      required
                      maxLength={32}
                      value={details.phone}
                      onChange={(event) =>
                        setDetails({ ...details, phone: event.target.value })
                      }
                    />
                  </label>
                  <label className={`${styles.field} ${styles.fullWidth}`}>
                    Email address
                    <input
                      autoComplete="email"
                      name="email"
                      type="email"
                      placeholder="you@yourbusiness.com"
                      required
                      maxLength={254}
                      value={details.email}
                      onChange={(event) =>
                        setDetails({ ...details, email: event.target.value })
                      }
                    />
                  </label>
                </div>
                <button className={styles.primaryButton} type="submit">
                  Review details
                </button>
              </form>
            ) : (
              <div className={styles.review}>
                <h2>Your business</h2>
                <dl className={styles.detailList}>
                  <div>
                    <dt>Your name</dt>
                    <dd>{details.ownerName}</dd>
                  </div>
                  <div>
                    <dt>Business name</dt>
                    <dd>{details.businessName}</dd>
                  </div>
                  <div>
                    <dt>Category</dt>
                    <dd>{details.category}</dd>
                  </div>
                  <div>
                    <dt>City</dt>
                    <dd>{details.city}</dd>
                  </div>
                  <div>
                    <dt>Phone number</dt>
                    <dd>{details.phone}</dd>
                  </div>
                  <div>
                    <dt>Email address</dt>
                    <dd>{details.email}</dd>
                  </div>
                </dl>
                <p className={styles.paymentNote}>
                  You will enter your payment details securely on Paystack.
                  RIVO does not collect or store your card details.
                </p>
                {error && (
                  <p className={styles.error} role="alert">
                    {error}
                  </p>
                )}
                <div className={styles.reviewActions}>
                  <button
                    className={styles.secondaryButton}
                    type="button"
                    disabled={isPaying}
                    onClick={() => setStep("details")}
                  >
                    Edit details
                  </button>
                  <button
                    className={styles.primaryButton}
                    type="button"
                    disabled={isPaying}
                    onClick={payWithPaystack}
                  >
                    {isPaying
                      ? "Connecting to Paystack…"
                      : `Continue to Paystack · ${formatNaira(plan.amount)}`}
                  </button>
                </div>
              </div>
            )}
          </section>

          <aside className={styles.sidebar}>
            <section className={styles.summary}>
              <p className={styles.eyebrow}>ORDER SUMMARY</p>
              <div className={styles.planHeading}>
                <h2>{plan.name} plan</h2>
                {planId === "best" && (
                  <span className={styles.badge}>Best value</span>
                )}
              </div>
              <ul>
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#F5D547"
                      strokeWidth="3"
                      aria-hidden="true"
                    >
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>
              <div className={styles.total}>
                <span>Total</span>
                <strong>{formatNaira(plan.amount)}</strong>
              </div>
              <Link className={styles.changePlan} href="/#pricing">
                Change plan
              </Link>
            </section>
            <section className={styles.help}>
              <div className={styles.helpIcon} aria-hidden="true">
                ?
              </div>
              <p>
                <strong>Need a hand?</strong>
                <span>
                  Our customer care team is available 24/7 via{" "}
                  <a
                    href="https://wa.me/447863776935"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WhatsApp
                  </a>{" "}
                  and <a href="mailto:rivo@scopex.org">email</a>.
                </span>
              </p>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
