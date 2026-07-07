"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { packageFormSchema } from "@/lib/validators/settings";
import { idSchema } from "@/lib/validators/common";
import { checkRateLimit } from "@/lib/rate-limit";
import { createPackage, updatePackage, deleteOrArchivePackage } from "@/data/packages";

export type ActionState = { error: string | null; message?: string };

export async function createPackageAction(input: unknown): Promise<ActionState> {
  const ctx = await requireOwner();
  const rl = await checkRateLimit("create_package");
  if (!rl.ok) return { error: rl.error };
  const parsed = packageFormSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };

  try {
    await createPackage(ctx.orgId, {
      name: parsed.data.name,
      speed_mbps: parsed.data.speedMbps,
      price_paisa: parsed.data.pricePaisa,
    });
    revalidatePath("/app/settings/packages");
    return { error: null, message: "Package added" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not add package." };
  }
}

export async function updatePackageAction(packageId: string, input: unknown): Promise<ActionState> {
  await requireOwner();
  const rl = await checkRateLimit("update_package");
  if (!rl.ok) return { error: rl.error };
  const idParsed = idSchema.safeParse(packageId);
  if (!idParsed.success) return { error: "Invalid package." };
  const parsed = packageFormSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };

  try {
    await updatePackage(idParsed.data, {
      name: parsed.data.name,
      speed_mbps: parsed.data.speedMbps,
      price_paisa: parsed.data.pricePaisa,
    });
    revalidatePath("/app/settings/packages");
    return { error: null, message: "Package updated" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not update package." };
  }
}

export async function removePackageAction(packageId: string): Promise<ActionState> {
  await requireOwner();
  const rl = await checkRateLimit("remove_package");
  if (!rl.ok) return { error: rl.error };
  const idParsed = idSchema.safeParse(packageId);
  if (!idParsed.success) return { error: "Invalid package." };
  try {
    const { archived } = await deleteOrArchivePackage(idParsed.data);
    revalidatePath("/app/settings/packages");
    return { error: null, message: archived ? "Package archived (still in use by clients)" : "Package deleted" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not remove package." };
  }
}
