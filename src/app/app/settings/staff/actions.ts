"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { inviteStaffSchema } from "@/lib/validators/settings";
import { idSchema } from "@/lib/validators/common";
import { checkRateLimit } from "@/lib/rate-limit";
import { inviteStaffMember, removeStaffMember } from "@/data/staff";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { error: string | null; message?: string };

export async function inviteStaffAction(input: unknown): Promise<ActionState> {
  const ctx = await requireOwner();
  // Tighter than the default: each invite sends a real email.
  const rl = await checkRateLimit("invite_staff", { max: 10, windowSeconds: 300 });
  if (!rl.ok) return { error: rl.error };
  const parsed = inviteStaffSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Enter a valid email." };

  // inviteStaffMember runs via the service-role client (see src/data/staff.ts),
  // which bypasses RLS entirely — this RPC call is the actual plan-limit gate.
  const supabase = await createClient();
  const { error: limitError } = await supabase.rpc("check_can_invite_staff", { p_org_id: ctx.orgId });
  if (limitError) return { error: limitError.message };

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  try {
    await inviteStaffMember(ctx.orgId, parsed.data.email, `${appUrl}/auth/confirm?next=/reset-password`);
    revalidatePath("/app/settings/staff");
    return { error: null, message: `Invitation sent to ${parsed.data.email}` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not send invite." };
  }
}

export async function removeStaffAction(userId: string): Promise<ActionState> {
  const ctx = await requireOwner();
  const rl = await checkRateLimit("remove_staff");
  if (!rl.ok) return { error: rl.error };
  const idParsed = idSchema.safeParse(userId);
  if (!idParsed.success) return { error: "Invalid staff member." };
  try {
    await removeStaffMember(ctx.orgId, idParsed.data);
    revalidatePath("/app/settings/staff");
    return { error: null, message: "Staff member removed" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not remove staff member." };
  }
}
