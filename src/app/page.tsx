import type { Metadata } from "next";
import Link from "next/link";
import { Users, Banknote, MessageCircle, Wifi, ChevronRight } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { ProductFrame } from "@/components/marketing/ProductFrame";
import { absoluteUrl } from "@/lib/seo";

const TITLE = "Rabta — ISP Billing & Client Management Software";
const DESCRIPTION =
  "Manage clients, bill with partial payments, send WhatsApp reminders and monitor MikroTik routers — all in one place. Free 14-day trial for Pakistani ISPs.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: absoluteUrl("/") },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: absoluteUrl("/"),
    type: "website",
    images: [{ url: absoluteUrl("/api/og?title=Rabta&subtitle=ISP+billing,+clients+%26+WhatsApp+reminders") }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [absoluteUrl("/api/og?title=Rabta&subtitle=ISP+billing,+clients+%26+WhatsApp+reminders")],
  },
};

const FEATURES = [
  {
    slug: "client-management",
    icon: Users,
    title: "Clients & billing in one place",
    body: "Every client, their plan, balance and connection history — searchable and organized, no more scattered registers or spreadsheets.",
  },
  {
    slug: "billing",
    icon: Banknote,
    title: "Partial payments, handled properly",
    body: "Record cash, JazzCash, EasyPaisa or bank transfers. Half-payments are tracked automatically, not a workaround.",
  },
  {
    slug: "whatsapp-reminders",
    icon: MessageCircle,
    title: "WhatsApp reminders that send themselves",
    body: "Due-soon and overdue reminders go out automatically, in a respectful tone your clients expect — no more manual follow-up calls.",
  },
  {
    slug: "mikrotik-monitoring",
    icon: Wifi,
    title: "Know when a router goes down",
    body: "Real-time MikroTik router status, so you find out about an outage before your clients start calling.",
  },
];

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Rabta",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description: DESCRIPTION,
    offers: {
      "@type": "Offer",
      price: "2500",
      priceCurrency: "PKR",
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <MarketingHeader />

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 md:px-8 pt-14 pb-16 md:pt-20 md:pb-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="font-display text-3xl md:text-[42px] leading-tight font-bold text-ink">
              Apne internet clients, bills aur recovery — sab aik jagah.
            </h1>
            <p className="text-base md:text-lg mt-5 text-sub max-w-lg">
              Rabta is billing and client management built for local Pakistani ISPs — partial
              payments, automatic WhatsApp reminders, and MikroTik router status, without the
              enterprise-software clutter.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-teal hover:-translate-y-0.5 transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
              >
                Start free 14-day trial <ChevronRight size={16} />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-sub bg-white border border-line hover:bg-teal-tint transition-colors"
              >
                See pricing
              </Link>
            </div>
            <p className="text-xs text-sub mt-4">No credit card needed. Cancel any time.</p>
          </div>
          <ProductFrame />
        </section>

        <section id="features" className="bg-white border-y border-line py-16 md:py-20">
          <div className="max-w-6xl mx-auto px-4 md:px-8">
            <h2 className="font-display text-2xl md:text-3xl font-bold text-ink text-center max-w-xl mx-auto">
              Everything a growing ISP needs to run billing day to day
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-12">
              {FEATURES.map((f) => (
                <Link
                  key={f.slug}
                  href={`/features/${f.slug}`}
                  className="rounded-2xl bg-white border border-line p-6 hover:-translate-y-0.5 transition-transform shadow-[0_1px_3px_rgba(18,36,33,0.05)]"
                >
                  <span className="w-10 h-10 rounded-xl flex items-center justify-center bg-teal-tint mb-4">
                    <f.icon size={18} className="text-teal" />
                  </span>
                  <h3 className="font-display font-semibold text-ink mb-1.5">{f.title}</h3>
                  <p className="text-sm text-sub leading-relaxed">{f.body}</p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal mt-3">
                    Learn more <ChevronRight size={13} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 md:px-8 py-16 md:py-20 text-center">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">Simple pricing, in PKR</h2>
          <p className="text-sub mt-2 max-w-lg mx-auto">
            Start free for 14 days. No setup fees, no hidden charges — pay monthly as your client
            base grows.
          </p>
          <Link
            href="/pricing"
            className="inline-flex items-center gap-2 mt-6 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-teal hover:-translate-y-0.5 transition-transform"
          >
            View plans &amp; pricing <ChevronRight size={16} />
          </Link>
        </section>

        <section className="bg-teal-tint py-16 md:py-20">
          <div className="max-w-2xl mx-auto px-4 md:px-8 text-center">
            <h2 className="font-display text-2xl md:text-3xl font-bold text-teal-dark">
              Ready to stop chasing payments manually?
            </h2>
            <p className="text-teal-dark/80 mt-2">Set up your ISP in Rabta in under a minute.</p>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 mt-6 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-teal hover:-translate-y-0.5 transition-transform"
            >
              Start free 14-day trial <ChevronRight size={16} />
            </Link>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
