"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { submitUpgradeRequestSchema } from "@/lib/validators/upgrade";
import { checkRateLimit } from "@/lib/rate-limit";
import { createUpgradeRequest } from "@/data/upgrade";
import { logger } from "@/lib/logger";

export type ActionState = { error: string | null; message?: string };

export async function submitUpgradeRequestAction(input: unknown): Promise<ActionState> {
  const ctx = await requireOwner();
  const rl = await checkRateLimit("submit_upgrade_request", { max: 5, windowSeconds: 300 });
  if (!rl.ok) return { error: rl.error };

  const parsed = submitUpgradeRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }

  try {
    await createUpgradeRequest(ctx.orgId, {
      requested_plan: parsed.data.requestedPlan,
      amount_paisa: parsed.data.amountPaisa,
      payment_reference: parsed.data.paymentReference,
      screenshot_path: parsed.data.screenshotPath ?? null,
    });
    logger.info("upgrade_request_submitted", {
      orgId: ctx.orgId,
      requestedPlan: parsed.data.requestedPlan,
      amountPaisa: parsed.data.amountPaisa,
    });
    revalidatePath("/app/upgrade");
    return { error: null, message: "Upgrade request submitted — we'll review it shortly." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not submit your upgrade request." };
  }
}
