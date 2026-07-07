import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logger } from "@/lib/logger";

// Browsers POST this shape for both classic `report-uri` and the newer
// Reporting API; both wrap the real violation fields loosely, so this stays
// a passthrough record rather than a strict per-field schema.
const cspReportSchema = z.record(z.string(), z.unknown());

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = cspReportSchema.safeParse(body);
  logger.warn("csp_violation", { report: parsed.success ? parsed.data : null });
  return NextResponse.json({ ok: true });
}
