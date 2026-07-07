/**
 * Crawls the static marketing routes against a running server and asserts
 * every page has a <title> (≤60 chars) and meta description (≤155 chars),
 * and that no two pages share the same title or description.
 *
 * Usage: start the app (`npm run build && npm start`, or `npm run dev`),
 * then run:
 *   node scripts/check-meta.ts
 * Optionally point it elsewhere: CHECK_META_BASE_URL=https://... node scripts/check-meta.ts
 */

const BASE_URL = process.env.CHECK_META_BASE_URL ?? "http://localhost:3000";

const FEATURE_SLUGS = ["client-management", "billing", "whatsapp-reminders", "mikrotik-monitoring"];
const CITY_SLUGS = ["lahore", "karachi", "islamabad", "faisalabad", "rawalpindi", "multan", "gujranwala"];

const STATIC_PATHS = [
  "/",
  "/pricing",
  ...FEATURE_SLUGS.map((s) => `/features/${s}`),
  ...CITY_SLUGS.map((c) => `/isp-software/${c}`),
];

const TITLE_LIMIT = 60;
const DESCRIPTION_LIMIT = 155;

function extract(html: string, re: RegExp): string | null {
  const m = html.match(re);
  return m ? m[1].trim() : null;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

type PageResult = { path: string; title: string | null; description: string | null };

async function fetchPage(path: string): Promise<PageResult> {
  const res = await fetch(`${BASE_URL}${path}`);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${path}`);
  }
  const html = await res.text();
  const title = extract(html, /<title>([^<]*)<\/title>/i);
  const description = extract(html, /<meta\s+name="description"\s+content="([^"]*)"/i);
  return {
    path,
    title: title ? decodeEntities(title) : null,
    description: description ? decodeEntities(description) : null,
  };
}

async function main() {
  let ok = true;
  const results: PageResult[] = [];

  for (const path of STATIC_PATHS) {
    try {
      const result = await fetchPage(path);
      results.push(result);
    } catch (e) {
      console.error(`FAIL ${path}: ${e instanceof Error ? e.message : e}`);
      ok = false;
    }
  }

  for (const r of results) {
    if (!r.title) {
      console.error(`FAIL ${r.path}: missing <title>`);
      ok = false;
    } else if (r.title.length > TITLE_LIMIT) {
      console.error(`FAIL ${r.path}: title is ${r.title.length} chars (limit ${TITLE_LIMIT}): "${r.title}"`);
      ok = false;
    }

    if (!r.description) {
      console.error(`FAIL ${r.path}: missing meta description`);
      ok = false;
    } else if (r.description.length > DESCRIPTION_LIMIT) {
      console.error(
        `FAIL ${r.path}: description is ${r.description.length} chars (limit ${DESCRIPTION_LIMIT})`,
      );
      ok = false;
    }
  }

  const byTitle = new Map<string, string[]>();
  const byDescription = new Map<string, string[]>();
  for (const r of results) {
    if (r.title) byTitle.set(r.title, [...(byTitle.get(r.title) ?? []), r.path]);
    if (r.description) byDescription.set(r.description, [...(byDescription.get(r.description) ?? []), r.path]);
  }

  for (const [title, paths] of byTitle) {
    if (paths.length > 1) {
      console.error(`FAIL duplicate title "${title}" on: ${paths.join(", ")}`);
      ok = false;
    }
  }
  for (const [, paths] of byDescription) {
    if (paths.length > 1) {
      console.error(`FAIL duplicate description on: ${paths.join(", ")}`);
      ok = false;
    }
  }

  if (ok) {
    console.log(`PASS — ${results.length} pages checked, titles/descriptions unique and within length limits.`);
  } else {
    process.exitCode = 1;
  }
}

main();
