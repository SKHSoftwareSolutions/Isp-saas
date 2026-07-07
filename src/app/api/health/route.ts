import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";

export async function GET() {
  const start = Date.now();
  try {
    const supabase = await createClient();
    // public_isp_packages is explicitly granted to anon (see migration
    // 20260706184202_public_isp_pages_v2.sql) — this endpoint has no session
    // (uptime monitors don't send cookies), so anything RLS-gated to org
    // members would return an empty result via row filtering rather than a
    // real error, or a permission error if anon lacks a table grant at all —
    // neither reliably signals DB health. This view always answers cleanly.
    const { error } = await supabase.from("public_isp_packages").select("package_id").limit(1);
    const dbLatencyMs = Date.now() - start;

    if (error) {
      logger.error("health_check_db_error", { message: error.message, dbLatencyMs });
      return NextResponse.json({ ok: false, db: "unreachable", error: error.message }, { status: 503 });
    }

    return NextResponse.json({ ok: true, db: "reachable", dbLatencyMs });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    logger.error("health_check_exception", { message });
    return NextResponse.json({ ok: false, db: "unreachable", error: message }, { status: 503 });
  }
}
