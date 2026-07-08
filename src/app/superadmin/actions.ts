"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { requireSuperadmin } from "@/lib/superadmin";
import { idSchema } from "@/lib/validators/common";
import { IMPERSONATION_COOKIE } from "@/lib/auth";
import {
  getUpgradeRequest,
  reviewUpgradeRequest,
  setOrgPlan,
  setOrgSuspended,
  writeAuditLog,
} from "@/data/superadmin";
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
    await writeAuditLog(
      admin.email ?? "unknown",
      "upgrade_approved",
      request.org_id,
      `Approved ${request.requested_plan} plan (${parsed.data.note ?? "no note"})`,
    );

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
    await writeAuditLog(
      admin.email ?? "unknown",
      "upgrade_rejected",
      request.org_id,
      parsed.data.note ?? "no note",
    );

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

const planChangeSchema = z.object({
  orgId: z.string().uuid(),
  plan: z.enum(["basic", "pro"]),
});

/** Direct plan change — for comps, manual corrections, or upgrades arranged outside the normal request flow. */
export async function setOrgPlanDirectAction(input: unknown): Promise<ActionState> {
  const admin = await requireSuperadmin();
  const parsed = planChangeSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid request." };

  try {
    await setOrgPlan(parsed.data.orgId, parsed.data.plan);
    await writeAuditLog(admin.email ?? "unknown", "plan_changed_directly", parsed.data.orgId, `Set to ${parsed.data.plan}`);
    logger.info("superadmin_plan_changed_directly", { adminEmail: admin.email, orgId: parsed.data.orgId, plan: parsed.data.plan });
    revalidatePath("/superadmin");
    return { error: null, message: `Plan set to ${parsed.data.plan}` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not change the plan." };
  }
}

const suspendSchema = z.object({
  orgId: z.string().uuid(),
  reason: z.string().trim().min(1, "Enter a reason").max(300),
});

export async function suspendOrgAction(input: unknown): Promise<ActionState> {
  const admin = await requireSuperadmin();
  const parsed = suspendSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Enter a reason for the suspension." };

  try {
    await setOrgSuspended(parsed.data.orgId, true, parsed.data.reason);
    await writeAuditLog(admin.email ?? "unknown", "org_suspended", parsed.data.orgId, parsed.data.reason);
    logger.warn("superadmin_org_suspended", { adminEmail: admin.email, orgId: parsed.data.orgId, reason: parsed.data.reason });
    revalidatePath("/superadmin");
    return { error: null, message: "Organization suspended" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not suspend this organization." };
  }
}

export async function reactivateOrgAction(orgId: string): Promise<ActionState> {
  const admin = await requireSuperadmin();
  const idParsed = idSchema.safeParse(orgId);
  if (!idParsed.success) return { error: "Invalid organization." };

  try {
    await setOrgSuspended(idParsed.data, false, null);
    await writeAuditLog(admin.email ?? "unknown", "org_reactivated", idParsed.data, null);
    logger.info("superadmin_org_reactivated", { adminEmail: admin.email, orgId: idParsed.data });
    revalidatePath("/superadmin");
    return { error: null, message: "Organization reactivated" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not reactivate this organization." };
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

  await writeAuditLog(admin.email ?? "unknown", "impersonation_started", idParsed.data, null);
  logger.info("superadmin_impersonation_started", { adminEmail: admin.email, orgId: idParsed.data });
  redirect("/app");
}
