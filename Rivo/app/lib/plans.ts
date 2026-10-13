export const plans = {
  basic: {
    name: "Basic",
    amount: 5_000,
    features: [
      "Verified business profile on RIVO",
      "Basic search visibility",
    ],
  },
  best: {
    name: "Best",
    amount: 10_000,
    features: [
      "Everything in Basic",
      "Ongoing SEO growth",
      "Automation tools",
    ],
  },
  premium: {
    name: "Premium",
    amount: 30_000,
    features: [
      "Everything in Best",
      "Priority placement",
      "Dedicated support",
    ],
  },
} as const;

export type PlanId = keyof typeof plans;

export function isPlanId(value: string): value is PlanId {
  return Object.hasOwn(plans, value);
}

export function formatNaira(amount: number): string {
  return `₦${new Intl.NumberFormat("en-NG").format(amount)}`;
}
