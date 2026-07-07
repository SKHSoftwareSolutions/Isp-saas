export type CityPage = {
  slug: string;
  name: string;
  areas: string[];
  context: string;
  metaDescription: string;
};

export const CITY_PAGES: Record<string, CityPage> = {
  lahore: {
    slug: "lahore",
    name: "Lahore",
    areas: ["Johar Town", "Wapda Town", "Model Town", "Gulberg", "DHA", "Samanabad", "Township"],
    context:
      "Lahore's ISP market is split between PTCL's fixed-line broadband and dozens of local wireless and fiber operators serving specific neighborhoods — often one operator per housing society or a few blocks. That density means an ISP's client base spans several distinct areas, each with its own router, and staff who know the difference between a Johar Town outage and a DHA Phase 5 outage without checking a spreadsheet.",
    metaDescription:
      "ISP billing software for Lahore providers — track clients across Johar Town, DHA and Gulberg, with WhatsApp reminders in Urdu-English.",
  },
  karachi: {
    slug: "karachi",
    name: "Karachi",
    areas: ["Gulshan-e-Iqbal", "North Nazimabad", "DHA", "Clifton", "Malir", "Korangi", "Nazimabad"],
    context:
      "Karachi's sheer size means most local ISPs operate across multiple towns rather than one neighborhood — a client base spread from Gulshan-e-Iqbal to Malir is normal, not the exception. That scale is exactly where a paper register or a shared spreadsheet starts breaking down, and where knowing which router serves which area matters for fast outage response.",
    metaDescription:
      "ISP billing software for Karachi providers — manage clients across Gulshan, Nazimabad, DHA and more, with partial payments tracked.",
  },
  islamabad: {
    slug: "islamabad",
    name: "Islamabad",
    areas: ["F-10", "G-11", "I-8", "Bahria Town", "DHA", "E-11", "PWD"],
    context:
      "Islamabad's sector-based layout means local ISPs often organize their client base by sector rather than by informal neighborhood names — F-10 and G-11 are billing zones as much as they are addresses. Newer housing schemes like Bahria Town and DHA add a second layer of coverage area that a client list needs to track alongside the sector.",
    metaDescription:
      "ISP billing software for Islamabad providers — organize clients by sector (F-10, G-11, I-8) with automatic WhatsApp reminders.",
  },
  faisalabad: {
    slug: "faisalabad",
    name: "Faisalabad",
    areas: ["Madina Town", "Peoples Colony", "Jinnah Colony", "Samanabad", "D Ground", "Gulistan Colony"],
    context:
      "As Pakistan's textile hub, Faisalabad has a mix of dense residential colonies and industrial areas, each often served by a different local wireless provider. Billing clients across Madina Town and D Ground with different due dates and package tiers is common — exactly the kind of variation a spreadsheet handles poorly and purpose-built billing software handles well.",
    metaDescription:
      "ISP billing software for Faisalabad providers — manage clients across Madina Town, Peoples Colony and more, with MikroTik monitoring.",
  },
  rawalpindi: {
    slug: "rawalpindi",
    name: "Rawalpindi",
    areas: ["Satellite Town", "Chaklala", "Bahria Town", "Askari", "Committee Chowk", "Westridge"],
    context:
      "Rawalpindi's proximity to Islamabad means many local ISPs serve both cities' client bases from one office, spanning cantonment areas like Chaklala and Askari alongside civilian neighborhoods like Satellite Town. Different billing conventions between cantonment and civilian areas make a flexible due-date and package system more useful here than a one-size-fits-all invoice.",
    metaDescription:
      "ISP billing software for Rawalpindi providers — track clients across Satellite Town, Chaklala, Bahria Town and more.",
  },
  multan: {
    slug: "multan",
    name: "Multan",
    areas: ["Cantt", "Gulgasht Colony", "Shah Rukn-e-Alam", "Bosan Road", "Model Town"],
    context:
      "Multan's local ISPs typically grew from single-neighborhood wireless setups into multi-area operations covering Cantt, Gulgasht Colony and the Bosan Road corridor. That growth is usually the point where a founder-run register stops being enough, and where knowing which clients are overdue by area — not just by name — starts to matter for staff on the ground.",
    metaDescription:
      "ISP billing software for Multan providers — manage clients across Cantt, Gulgasht Colony, Bosan Road and more, with WhatsApp reminders.",
  },
  gujranwala: {
    slug: "gujranwala",
    name: "Gujranwala",
    areas: ["Model Town", "Satellite Town", "Wapda Town", "Civil Lines", "People's Colony"],
    context:
      "Gujranwala's ISP market is dominated by local wireless operators competing closely on price in dense residential areas like Satellite Town and Wapda Town. In that competitive environment, fast payment recovery and reliable WhatsApp follow-up matter more than they would in a market with less competition — a client who feels chased will switch providers easily.",
    metaDescription:
      "ISP billing software for Gujranwala providers — manage clients across Model Town, Satellite and Wapda Town, with partial payment tracking.",
  },
};

export function getCityPage(slug: string): CityPage | null {
  return CITY_PAGES[slug] ?? null;
}
