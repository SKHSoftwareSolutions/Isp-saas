import Link from "next/link";

const CITIES = ["lahore", "karachi", "islamabad", "faisalabad", "rawalpindi", "multan", "gujranwala"];

const FEATURES = [
  { slug: "client-management", label: "Client management" },
  { slug: "billing", label: "Billing & partial payments" },
  { slug: "whatsapp-reminders", label: "WhatsApp reminders" },
  { slug: "mikrotik-monitoring", label: "MikroTik monitoring" },
];

export function MarketingFooter() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-10 grid grid-cols-2 sm:grid-cols-4 gap-8 text-sm">
        <div className="col-span-2 sm:col-span-1">
          <p className="font-display font-bold text-ink mb-2">Rabta</p>
          <p className="text-sub text-xs leading-relaxed">
            Client management, billing and WhatsApp reminders for local internet service providers in
            Pakistan.
          </p>
        </div>
        <div>
          <p className="font-semibold text-ink mb-2 text-xs uppercase tracking-wide">Features</p>
          <ul className="flex flex-col gap-1.5">
            {FEATURES.map((f) => (
              <li key={f.slug}>
                <Link href={`/features/${f.slug}`} className="text-sub hover:text-ink">
                  {f.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-semibold text-ink mb-2 text-xs uppercase tracking-wide">ISP software by city</p>
          <ul className="flex flex-col gap-1.5">
            {CITIES.map((c) => (
              <li key={c}>
                <Link href={`/isp-software/${c}`} className="text-sub hover:text-ink capitalize">
                  {c}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-semibold text-ink mb-2 text-xs uppercase tracking-wide">Company</p>
          <ul className="flex flex-col gap-1.5">
            <li>
              <Link href="/pricing" className="text-sub hover:text-ink">
                Pricing
              </Link>
            </li>
            <li>
              <Link href="/login" className="text-sub hover:text-ink">
                Sign in
              </Link>
            </li>
            <li>
              <Link href="/signup" className="text-sub hover:text-ink">
                Start free trial
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="max-w-6xl mx-auto px-4 md:px-8 py-4 text-xs text-sub">
          © {new Date().getFullYear()} Rabta. Built for Pakistani ISPs.
        </p>
      </div>
    </footer>
  );
}
