import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, MapPin } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { absoluteUrl } from "@/lib/seo";
import { CITY_PAGES, getCityPage } from "./data";

export function generateStaticParams() {
  return Object.keys(CITY_PAGES).map((city) => ({ city }));
}

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
  const { city } = await params;
  const page = getCityPage(city);
  if (!page) return {};

  const title = `ISP Billing Software in ${page.name} — Rabta`;
  return {
    title,
    description: page.metaDescription,
    alternates: { canonical: absoluteUrl(`/isp-software/${city}`) },
    openGraph: { title, description: page.metaDescription, url: absoluteUrl(`/isp-software/${city}`) },
  };
}

export default async function CityPage({ params }: { params: Promise<{ city: string }> }) {
  const { city } = await params;
  const page = getCityPage(city);
  if (!page) notFound();

  return (
    <div className="min-h-screen flex flex-col bg-bg">
      <MarketingHeader />

      <main className="flex-1">
        <section className="max-w-3xl mx-auto px-4 md:px-8 pt-14 pb-8">
          <h1 className="font-display text-3xl md:text-4xl font-bold text-ink">
            ISP billing software for {page.name}
          </h1>
          <p className="text-sub mt-4 text-base leading-relaxed">{page.context}</p>
        </section>

        <section className="max-w-3xl mx-auto px-4 md:px-8 pb-10">
          <div className="rounded-2xl bg-white border border-line p-6">
            <h2 className="font-display font-semibold text-ink mb-3 flex items-center gap-2">
              <MapPin size={16} className="text-teal" /> Areas ISPs on Rabta serve in {page.name}
            </h2>
            <div className="flex flex-wrap gap-2">
              {page.areas.map((area) => (
                <span key={area} className="px-3 py-1.5 rounded-lg text-sm bg-teal-tint text-teal-dark">
                  {area}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="max-w-3xl mx-auto px-4 md:px-8 pb-16">
          <div className="rounded-2xl bg-white border border-line p-6">
            <h2 className="font-display font-semibold text-ink mb-2">
              Why local ISPs in {page.name} use Rabta
            </h2>
            <ul className="flex flex-col gap-3 mt-4 text-sm text-sub">
              <li>
                <strong className="text-ink">One client list, not a register.</strong> Search any
                client by name, area or package in seconds.
              </li>
              <li>
                <strong className="text-ink">Partial payments tracked properly.</strong> Half-payments
                are common — Rabta tracks exactly what&apos;s still owed.
              </li>
              <li>
                <strong className="text-ink">WhatsApp reminders in the tone clients expect.</strong>{" "}
                Respectful Urdu-English reminders sent automatically, before and after the due date.
              </li>
              <li>
                <strong className="text-ink">Router status at a glance.</strong> Know about an
                outage in your area before the complaint calls start.
              </li>
            </ul>
          </div>
        </section>

        <section className="bg-teal-tint py-14">
          <div className="max-w-xl mx-auto px-4 md:px-8 text-center">
            <h2 className="font-display text-2xl font-bold text-teal-dark">
              Set up your {page.name} ISP on Rabta
            </h2>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 mt-5 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-teal hover:-translate-y-0.5 transition-transform"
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
