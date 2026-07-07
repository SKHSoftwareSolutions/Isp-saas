import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { absoluteUrl } from "@/lib/seo";
import { FEATURE_PAGES, getFeaturePage } from "./data";

export function generateStaticParams() {
  return Object.keys(FEATURE_PAGES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = getFeaturePage(slug);
  if (!page) return {};

  return {
    title: page.metaTitle,
    description: page.metaDescription,
    alternates: { canonical: absoluteUrl(`/features/${slug}`) },
    openGraph: { title: page.metaTitle, description: page.metaDescription, url: absoluteUrl(`/features/${slug}`) },
  };
}

export default async function FeaturePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getFeaturePage(slug);
  if (!page) notFound();

  return (
    <div className="min-h-screen flex flex-col bg-bg">
      <MarketingHeader />

      <main className="flex-1">
        <section className="max-w-3xl mx-auto px-4 md:px-8 pt-14 pb-10">
          <Link href="/#features" className="inline-flex items-center gap-1.5 text-sm font-medium text-teal mb-6">
            <ChevronLeft size={16} /> All features
          </Link>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-ink">{page.title}</h1>
          <p className="text-sub mt-4 text-base leading-relaxed">{page.intro}</p>
        </section>

        <section className="max-w-3xl mx-auto px-4 md:px-8 pb-16 flex flex-col gap-6">
          {page.points.map((point) => (
            <div key={point.heading} className="rounded-2xl bg-white border border-line p-6">
              <h2 className="font-display font-semibold text-ink mb-2">{point.heading}</h2>
              <p className="text-sm text-sub leading-relaxed">{point.body}</p>
            </div>
          ))}
        </section>

        <section className="bg-teal-tint py-14">
          <div className="max-w-xl mx-auto px-4 md:px-8 text-center">
            <h2 className="font-display text-2xl font-bold text-teal-dark">Try it free for 14 days</h2>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 mt-5 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-teal hover:-translate-y-0.5 transition-transform"
            >
              Start free trial <ChevronRight size={16} />
            </Link>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
