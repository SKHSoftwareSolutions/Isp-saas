"use server";

import { revalidatePath } from "next/cache";
import { requireSessionOrgContext } from "@/lib/auth";
import { routerFormSchema } from "@/lib/validators/settings";
import { idSchema } from "@/lib/validators/common";
import { checkRateLimit } from "@/lib/rate-limit";
import { createRouter, updateRouter, syncRouter } from "@/data/routers";
import { encrypt } from "@/lib/crypto";

export type ActionState = { error: string | null; message?: string };

export async function createRouterAction(input: unknown): Promise<ActionState> {
  const ctx = await requireSessionOrgContext();
  const rl = await checkRateLimit("create_router");
  if (!rl.ok) return { error: rl.error };
  const parsed = routerFormSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };

  try {
    await createRouter(ctx.orgId, {
      name: parsed.data.name,
      model: parsed.data.model,
      area: parsed.data.area,
      host: parsed.data.host ?? null,
      api_port: parsed.data.apiPort ?? null,
      api_username: parsed.data.apiUsername ?? null,
      api_password_encrypted: parsed.data.apiPassword ? encrypt(parsed.data.apiPassword) : null,
      allow_self_signed_cert: parsed.data.allowSelfSignedCert,
    });
    revalidatePath("/app/network");
    return { error: null, message: "Router added" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not add router." };
  }
}

export async function updateRouterAction(routerId: string, input: unknown): Promise<ActionState> {
  await requireSessionOrgContext();
  const rl = await checkRateLimit("update_router");
  if (!rl.ok) return { error: rl.error };
  const idParsed = idSchema.safeParse(routerId);
  if (!idParsed.success) return { error: "Invalid router." };
  const parsed = routerFormSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };

  try {
    await updateRouter(idParsed.data, {
      name: parsed.data.name,
      model: parsed.data.model,
      area: parsed.data.area,
      host: parsed.data.host ?? null,
      api_port: parsed.data.apiPort ?? null,
      api_username: parsed.data.apiUsername ?? null,
      allow_self_signed_cert: parsed.data.allowSelfSignedCert,
      // Blank password on edit means "keep the existing one" (same pattern as WhatsApp credentials).
      ...(parsed.data.apiPassword ? { api_password_encrypted: encrypt(parsed.data.apiPassword) } : {}),
    });
    revalidatePath("/app/network");
    return { error: null, message: "Router updated" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not update router." };
  }
}

export async function syncRouterAction(routerId: string): Promise<ActionState> {
  await requireSessionOrgContext();
  // Tighter than the default: this makes a real network call to the router itself.
  const rl = await checkRateLimit("sync_router", { max: 10, windowSeconds: 60 });
  if (!rl.ok) return { error: rl.error };
  const idParsed = idSchema.safeParse(routerId);
  if (!idParsed.success) return { error: "Invalid router." };
  try {
    const router = await syncRouter(idParsed.data);
    revalidatePath("/app/network");
    return { error: null, message: router.online ? `${router.name} is online` : `${router.name} is still unreachable` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not sync router." };
  }
}
