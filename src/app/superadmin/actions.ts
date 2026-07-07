"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { requireSuperadmin } from "@/lib/superadmin";
import { idSchema } from "@/lib/validators/common";
import { IMPERSONATION_COOKIE } from "@/lib/auth";
import { getUpgradeRequest, reviewUpgradeRequest, setOrgPlan } from "@/data/superadmin";
import { logger } from "@/lib/logger";

export type ActionState = { error: string | null; message?: string };

const reviewSchema = z.object({
  requestId: z.string().uuid(),
  note: z.string().trim().max(500).optional(),
});

export async function approveUpgradeRequestAction(input: unknown): Promise<ActionState> {
  const admin = await requireSuperadmin();
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid request." };

  try {
    const request = await getUpgradeRequest(parsed.data.requestId);
    if (!request) return { error: "Upgrade request not found." };
    if (request.status !== "pending") return { error: "This request was already reviewed." };

    await setOrgPlan(request.org_id, request.requested_plan as "basic" | "pro");
    await reviewUpgradeRequest(parsed.data.requestId, "approved", admin.id, parsed.data.note ?? null);

    logger.info("superadmin_upgrade_approved", {
      adminEmail: admin.email,
      orgId: request.org_id,
      requestId: parsed.data.requestId,
      plan: request.requested_plan,
    });
    revalidatePath("/superadmin");
    return { error: null, message: "Upgrade approved" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not approve this request." };
  }
}

export async function rejectUpgradeRequestAction(input: unknown): Promise<ActionState> {
  const admin = await requireSuperadmin();
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid request." };

  try {
    const request = await getUpgradeRequest(parsed.data.requestId);
    if (!request) return { error: "Upgrade request not found." };
    if (request.status !== "pending") return { error: "This request was already reviewed." };

    await reviewUpgradeRequest(parsed.data.requestId, "rejected", admin.id, parsed.data.note ?? null);

    logger.info("superadmin_upgrade_rejected", {
      adminEmail: admin.email,
      orgId: request.org_id,
      requestId: parsed.data.requestId,
    });
    revalidatePath("/superadmin");
    return { error: null, message: "Upgrade rejected" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not reject this request." };
  }
}

export async function startImpersonatingAction(orgId: string) {
  const admin = await requireSuperadmin();
  const idParsed = idSchema.safeParse(orgId);
  if (!idParsed.success) redirect("/superadmin");

  const cookieStore = await cookies();
  cookieStore.set(IMPERSONATION_COOKIE, idParsed.data, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 2, // 2 hours — a support session shouldn't linger indefinitely
  });

  logger.info("superadmin_impersonation_started", { adminEmail: admin.email, orgId: idParsed.data });
  redirect("/app");
}
