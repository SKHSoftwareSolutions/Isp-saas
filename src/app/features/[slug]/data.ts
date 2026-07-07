export type FeaturePage = {
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  points: { heading: string; body: string }[];
};

export const FEATURE_PAGES: Record<string, FeaturePage> = {
  "client-management": {
    slug: "client-management",
    title: "Client management built for local ISPs",
    metaTitle: "ISP Client Management Software — Rabta",
    metaDescription:
      "Manage every client, connection and PPPoE login in one searchable list. Built for Pakistani ISPs replacing registers and spreadsheets.",
    intro:
      "Most local ISPs run their client list out of a paper register or a spreadsheet that only one person understands. Rabta replaces both with a searchable, filterable client list your whole office can use.",
    points: [
      {
        heading: "Search by name, address or plan",
        body: "Find any client in seconds — by name, area, phone number, or the package they're on.",
      },
      {
        heading: "PPPoE credentials, generated and stored safely",
        body: "Generate a username and password for every new connection with one click. Credentials are encrypted at rest, not sitting in a spreadsheet column.",
      },
      {
        heading: "Full connection history",
        body: "Router, ONU, installation date and package changes — everything about a client's connection, in one profile.",
      },
      {
        heading: "Suspend and reconnect in one click",
        body: "Pause a non-paying client's connection and restore it the moment they clear their dues, with an activity log tracking every change.",
      },
    ],
  },
  billing: {
    slug: "billing",
    title: "Billing that understands partial payments",
    metaTitle: "ISP Billing Software with Partial Payments — Rabta",
    metaDescription:
      "Generate monthly invoices automatically, record cash/JazzCash/EasyPaisa payments, and track partial payments properly — built for Pakistani ISPs.",
    intro:
      "Clients in Pakistan often pay in installments — half now, half next week. Most billing software treats that as an edge case. Rabta treats it as the normal case.",
    points: [
      {
        heading: "One click to generate the month's invoices",
        body: "Every active client gets billed automatically for the new month — no manual re-entry, and it's safe to run twice.",
      },
      {
        heading: "Partial payments tracked automatically",
        body: "Record any amount received — full, half, or a random top-up — and Rabta tracks exactly what's still pending on that invoice.",
      },
      {
        heading: "Cash, JazzCash, EasyPaisa or bank transfer",
        body: "Record how a client actually paid, matching how ISPs are really paid on the ground in Pakistan.",
      },
      {
        heading: "PDF invoices and receipts",
        body: "Every invoice and payment gets a downloadable PDF, with your ISP's name and WhatsApp number on it.",
      },
    ],
  },
  "whatsapp-reminders": {
    slug: "whatsapp-reminders",
    title: "WhatsApp reminders that send themselves",
    metaTitle: "Automatic WhatsApp Payment Reminders for ISPs — Rabta",
    metaDescription:
      "Automatic, respectful WhatsApp payment reminders before and after the due date — sent through the official WhatsApp Cloud API, not a personal number.",
    intro:
      "Chasing overdue clients by phone call is slow and easy to forget. Rabta sends a respectful WhatsApp reminder automatically, before and after a bill is due.",
    points: [
      {
        heading: "Due-soon and overdue reminders, automatically",
        body: "A gentle reminder 3 days before the due date, a follow-up the day after, and a firmer notice a week overdue — all scheduled, all automatic.",
      },
      {
        heading: "Sent through the official WhatsApp Business API",
        body: "Messages send from your ISP's own WhatsApp Business number via Meta's Cloud API, not a personal phone that gets flagged for spam.",
      },
      {
        heading: "Two-way conversations, in one place",
        body: "When a client replies, it shows up right in their profile — so your staff can see the whole conversation before calling.",
      },
      {
        heading: "Payment and reconnection notices too",
        body: "Clients get a thank-you message after paying, and a notice the moment their connection is restored.",
      },
    ],
  },
  "mikrotik-monitoring": {
    slug: "mikrotik-monitoring",
    title: "Know when a router goes down before your clients tell you",
    metaTitle: "MikroTik Router Monitoring for ISPs — Rabta",
    metaDescription:
      "Real-time MikroTik router status and reachability checks, with client counts per router — so outages get caught early, not after complaint calls.",
    intro:
      "For a local ISP, a router going down means angry phone calls within minutes. Rabta checks every router's reachability automatically, so you find out first.",
    points: [
      {
        heading: "Live status for every router",
        body: "See which routers are online or offline at a glance, with a red alert the moment one drops.",
      },
      {
        heading: "Client count per router",
        body: "Know exactly how many clients are affected by an outage before you even pick up the phone.",
      },
      {
        heading: "Automatic reachability checks",
        body: "Routers are checked automatically in the background, and the status is always current — no manual refreshing.",
      },
      {
        heading: "One place to add and manage routers",
        body: "Add a new router, assign clients to it, and track its area and model — all from the Network page.",
      },
    ],
  },
};

export function getFeaturePage(slug: string): FeaturePage | null {
  return FEATURE_PAGES[slug] ?? null;
}
