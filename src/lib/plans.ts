/**
 * Placeholder pricing — adjust to whatever you actually want to charge.
 * Limits (150 clients / 2 staff on Basic, unlimited clients / 10 staff on
 * Pro) are enforced server-side in Postgres (see
 * supabase/migrations/20260707101707_plan_enforcement.sql) — this file is
 * display-only, kept in sync with those numbers by hand.
 */
export const PLANS = {
  basic: {
    label: "Basic",
    pricePaisa: 200_000, // Rs 2,000/month
    clientLimit: 150,
    staffLimit: 2,
    features: ["Up to 150 clients", "2 staff accounts", "WhatsApp reminders & billing"],
  },
  pro: {
    label: "Pro",
    pricePaisa: 500_000, // Rs 5,000/month
    clientLimit: null,
    staffLimit: 10,
    features: [
      "Unlimited clients",
      "10 staff accounts",
      "Auto-suspend on non-payment",
      "Public ISP status page",
    ],
  },
} as const;

export type PlanTier = keyof typeof PLANS;
