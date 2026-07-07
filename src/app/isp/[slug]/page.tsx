import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Wifi, MessageCircle, MapPin } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { getPublicIspPage, listPublicIspPackages } from "@/data/public";
import { formatPKR } from "@/lib/format";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

function waMeLink(number: string): string {
  const digits = number.replace(/\D/g, "");
  const normalized = digits.startsWith("0") ? `92${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const org = await getPublicIspPage(slug);
  if (!org) return {};

  const title = `${org.name} — Internet Packages in ${org.city} | Rabta`;
  const description = `${org.name} offers internet packages in ${org.city}. View plans and contact them directly on WhatsApp.`;

  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(`/isp/${slug}`) },
    openGraph: { title, description, url: absoluteUrl(`/isp/${slug}`) },
  };
}

export default async function IspPublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const org = await getPublicIspPage(slug);
  if (!org) notFound();

  const packages = await listPublicIspPackages(org.org_id!);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: org.name,
    address: { "@type": "PostalAddress", addressLocality: org.city },
    ...(org.logo_url ? { image: org.logo_url } : {}),
    ...(org.whatsapp_number ? { telephone: org.whatsapp_number } : {}),
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <MarketingHeader />

      <main className="flex-1">
        <section className="max-w-2xl mx-auto px-4 md:px-8 pt-14 pb-8 text-center">
          {org.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={org.logo_url} alt={`${org.name} logo`} className="w-16 h-16 rounded-2xl object-cover mx-auto mb-4 border border-line" />
          ) : (
            <span className="w-16 h-16 rounded-2xl flex items-center justify-center bg-teal text-white mx-auto mb-4">
              <Wifi size={28} />
            </span>
          )}
          <h1 className="font-display text-3xl font-bold text-ink">{org.name}</h1>
          <p className="text-sub mt-1.5 flex items-center justify-center gap-1.5 text-sm">
            <MapPin size={14} /> {org.city}
          </p>
          <p className="text-xs text-sub mt-3">
            {org.routers_online ?? 0} of {org.routers_total ?? 0} routers online
          </p>
        </section>

        <section className="max-w-2xl mx-auto px-4 md:px-8 pb-10">
          <h2 className="font-display font-semibold text-ink mb-4 text-center">Internet packages</h2>
          {packages.length === 0 ? (
            <p className="text-sm text-sub text-center">No packages published yet — contact them directly for pricing.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {packages.map((pkg) => (
                <div key={pkg.package_id} className="rounded-2xl bg-white border border-line p-5">
                  <p className="font-display font-semibold text-ink">{pkg.name}</p>
                  <p className="text-xs text-sub mt-0.5">{pkg.speed_mbps} Mbps</p>
                  <p className="text-2xl font-bold font-display tabular-nums text-teal mt-3">
                    {formatPKR(pkg.price_paisa!)}
                    <span className="text-sm font-normal text-sub">/mo</span>
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {org.whatsapp_number && (
          <section className="max-w-2xl mx-auto px-4 md:px-8 pb-16 text-center">
            <a
              href={waMeLink(org.whatsapp_number)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-[#25D366] hover:opacity-90 transition-opacity"
            >
              <MessageCircle size={18} /> Contact {org.name} on WhatsApp
            </a>
          </section>
        )}
      </main>

      <MarketingFooter />
    </div>
  );
}
