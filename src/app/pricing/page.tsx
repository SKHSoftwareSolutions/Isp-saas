import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { absoluteUrl } from "@/lib/seo";

const TITLE = "Rabta Pricing — Trial, Basic & Pro Plans in PKR";
const DESCRIPTION =
  "Simple ISP billing software pricing in Pakistani Rupees. Free 14-day trial, then Rs 2,500/mo for up to 300 clients or Rs 4,500/mo unlimited.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: absoluteUrl("/pricing") },
  openGraph: { title: TITLE, description: DESCRIPTION, url: absoluteUrl("/pricing") },
};

const PLANS = [
  {
    name: "Trial",
    price: "Rs 0",
    period: "for 14 days",
    clients: "Up to 50 clients",
    features: ["All features unlocked", "WhatsApp reminders (dry-run)", "No credit card needed"],
    cta: "Start free trial",
    highlighted: false,
  },
  {
    name: "Basic",
    price: "Rs 2,500",
    period: "/month",
    clients: "Up to 300 clients",
    features: [
      "Unlimited invoices & payments",
      "Real WhatsApp reminders",
      "MikroTik router monitoring",
      "1 staff account",
    ],
    cta: "Start free trial",
    highlighted: true,
  },
  {
    name: "Pro",
    price: "Rs 4,500",
    period: "/month",
    clients: "Unlimited clients",
    features: [
      "Everything in Basic",
      "Unlimited staff accounts",
      "Public ISP page for your customers",
      "Priority support",
    ],
    cta: "Start free trial",
    highlighted: false,
  },
];

const FAQS = [
  {
    q: "Do I need a credit card to start the trial?",
    a: "No. Sign up and use every feature free for 14 days — no card required.",
  },
  {
    q: "Can I switch plans later?",
    a: "Yes, you can upgrade or downgrade at any time from your account settings as your client base grows.",
  },
  {
    q: "Does WhatsApp reminder sending cost extra?",
    a: "No — WhatsApp reminders are included in the Basic and Pro plans. You'll need your own WhatsApp Business API access from Meta, which is free to set up.",
  },
  {
    q: "What happens to my data if I cancel?",
    a: "Your data stays yours. You can export your client and billing records at any time, and we keep your data for 30 days after cancellation in case you change your mind.",
  },
  {
    q: "Is support available in Urdu?",
    a: "Yes, our support team can assist in both Urdu and English.",
  },
];

export default function PricingPage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <MarketingHeader />

      <main className="flex-1">
        <section className="max-w-4xl mx-auto px-4 md:px-8 pt-14 pb-8 text-center">
          <h1 className="font-display text-3xl md:text-4xl font-bold text-ink">Simple pricing, in PKR</h1>
          <p className="text-sub mt-3 max-w-lg mx-auto">
            No setup fees, no hidden charges. Start free, upgrade only when you need to.
          </p>
        </section>

        <section className="max-w-5xl mx-auto px-4 md:px-8 pb-16 grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl p-6 flex flex-col ${
                plan.highlighted
                  ? "bg-teal text-white shadow-[0_20px_60px_rgba(14,94,86,0.3)] md:-translate-y-2"
                  : "bg-white border border-line"
              }`}
            >
              <p className={`font-display font-bold text-lg ${plan.highlighted ? "text-white" : "text-ink"}`}>
                {plan.name}
              </p>
              <p className="mt-3">
                <span className={`text-3xl font-bold font-display tabular-nums ${plan.highlighted ? "text-white" : "text-ink"}`}>
                  {plan.price}
                </span>
                <span className={plan.highlighted ? "text-white/80" : "text-sub"}> {plan.period}</span>
              </p>
              <p className={`text-sm mt-1 ${plan.highlighted ? "text-white/80" : "text-sub"}`}>{plan.clients}</p>

              <ul className="flex flex-col gap-2.5 mt-6 mb-8 flex-1">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check size={16} className={plan.highlighted ? "text-white shrink-0 mt-0.5" : "text-teal shrink-0 mt-0.5"} />
                    <span className={plan.highlighted ? "text-white/90" : "text-ink"}>{f}</span>
                  </li>
                ))}
              </ul>

              <Link
                href="/signup"
                className={`text-center px-4 py-2.5 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 ${
                  plan.highlighted ? "bg-white text-teal-dark" : "bg-teal text-white"
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </section>

        <section className="max-w-3xl mx-auto px-4 md:px-8 pb-20">
          <h2 className="font-display text-2xl font-bold text-ink mb-6 text-center">Frequently asked questions</h2>
          <div className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-white overflow-hidden">
            {FAQS.map((faq) => (
              <div key={faq.q} className="p-5">
                <p className="font-semibold text-ink text-sm">{faq.q}</p>
                <p className="text-sm text-sub mt-1.5 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
