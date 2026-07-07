"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSessionOrgContext } from "@/lib/auth";
import { newClientSchema, updateClientSchema } from "@/lib/validators/clients";
import { idSchema } from "@/lib/validators/common";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClientWithInvoice, updateClient, setClientStatus, archiveClient, getClient } from "@/data/clients";
import { getLatestInvoiceForClient } from "@/data/invoices";
import { logActivity } from "@/data/activity";
import { getRouter } from "@/data/routers";
import { queuePendingRouterAction } from "@/data/pendingRouterActions";
import { mikrotik, RouterUnreachableError } from "@/lib/mikrotik";
import { sendWhatsAppTemplate } from "@/lib/whatsapp";
import { formatPKR } from "@/lib/format";
import type { WhatsAppTemplate } from "@/lib/whatsapp-templates";

export type ActionState = { error: string | null; message?: string };

export async function createClientAction(
  input: unknown,
): Promise<ActionState & { clientId?: string; username?: string }> {
  const ctx = await requireSessionOrgContext();
  const rl = await checkRateLimit("create_client");
  if (!rl.ok) return { error: rl.error };
  const parsed = newClientSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }
  const v = parsed.data;
  try {
    const clientId = await createClientWithInvoice(ctx.orgId, {
      name: v.name,
      phone: v.phone,
      cnic: v.cnic,
      address: v.address,
      city: v.city ?? null,
      packageId: v.packageId,
      speedMbps: v.speedMbps,
      pricePaisa: v.pricePaisa,
      routerId: v.routerId,
      onu: v.onu ?? null,
      username: v.username,
      passwordPlaintext: v.password,
      billingDay: v.billingDay,
    });
    revalidatePath("/app/clients");
    revalidatePath("/app");
    return { error: null, clientId, username: v.username };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not add client." };
  }
}

export async function updateClientAction(clientId: string, input: unknown): Promise<ActionState> {
  await requireSessionOrgContext();
  const rl = await checkRateLimit("update_client");
  if (!rl.ok) return { error: rl.error };
  const idParsed = idSchema.safeParse(clientId);
  if (!idParsed.success) return { error: "Invalid client." };
  const parsed = updateClientSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }
  const v = parsed.data;
  try {
    await updateClient(idParsed.data, {
      name: v.name,
      phone: v.phone,
      cnic: v.cnic,
      address: v.address,
      city: v.city ?? null,
      router_id: v.routerId,
      onu: v.onu ?? null,
    });
    revalidatePath(`/app/clients/${clientId}`);
    revalidatePath("/app/clients");
    return { error: null, message: "Client updated" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not update client." };
  }
}

export async function toggleSuspendAction(clientId: string): Promise<ActionState> {
  const ctx = await requireSessionOrgContext();
  const rl = await checkRateLimit("toggle_suspend");
  if (!rl.ok) return { error: rl.error };
  const idParsed = idSchema.safeParse(clientId);
  if (!idParsed.success) return { error: "Invalid client." };
  clientId = idParsed.data;
  const client = await getClient(clientId);
  if (!client) return { error: "Client not found." };

  const nextStatus = client.status === "suspended" ? "active" : "suspended";
  const router = client.router_id ? await getRouter(client.router_id) : null;
  const routerConn = {
    host: router?.host ?? null,
    apiPort: router?.api_port ?? null,
    apiUsername: router?.api_username ?? null,
    apiPasswordEncrypted: router?.api_password_encrypted ?? null,
    allowSelfSignedCert: router?.allow_self_signed_cert ?? true,
  };

  try {
    await setClientStatus(clientId, nextStatus);

    let routerPending = false;
    if (client.username && router) {
      try {
        if (nextStatus === "suspended") await mikrotik.disableUser(routerConn, client.username);
        else await mikrotik.enableUser(routerConn, client.username);
      } catch (routerErr) {
        if (!(routerErr instanceof RouterUnreachableError)) throw routerErr;
        await queuePendingRouterAction(
          ctx.orgId,
          router.id,
          clientId,
          client.username,
          nextStatus === "suspended" ? "disable" : "enable",
          routerErr.message,
        );
        routerPending = true;
      }
    }

    await logActivity(
      ctx.orgId,
      nextStatus === "suspended" ? "suspend" : "new",
      nextStatus === "suspended" ? `${client.name} suspended manually` : `${client.name} reconnected`,
    );
    await sendWhatsAppTemplate(
      ctx.orgId,
      clientId,
      nextStatus === "suspended" ? "suspension_notice" : "reconnection_notice",
      { firstName: client.name.split(" ")[0], orgName: ctx.org.name },
    );
    revalidatePath(`/app/clients/${clientId}`);
    revalidatePath("/app/clients");

    const action = nextStatus === "suspended" ? "suspended — connection paused" : "reconnected";
    return {
      error: null,
      message: routerPending
        ? `${client.name} marked ${nextStatus} — router is unreachable, the connection change is queued and will retry automatically`
        : `${client.name} ${action}`,
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not update status." };
  }
}

/** Picks due_soon / overdue_gentle / overdue_firm per the Phase 8/9 schedule based on the client's current invoice. */
function pickReminderTemplate(dueDate: string): WhatsAppTemplate {
  const daysUntilDue = Math.round((new Date(dueDate).getTime() - Date.now()) / 86_400_000);
  if (daysUntilDue > 0) return "due_soon";
  if (daysUntilDue >= -6) return "overdue_gentle";
  return "overdue_firm";
}

export async function sendReminderAction(clientId: string): Promise<ActionState> {
  const ctx = await requireSessionOrgContext();
  // Tighter than the default: each send is a real, billable WhatsApp message
  // to a real client — no reason to allow the same pace as a silent form save.
  const rl = await checkRateLimit("send_reminder", { max: 10, windowSeconds: 60 });
  if (!rl.ok) return { error: rl.error };
  const idParsed = idSchema.safeParse(clientId);
  if (!idParsed.success) return { error: "Invalid client." };
  clientId = idParsed.data;
  const client = await getClient(clientId);
  if (!client) return { error: "Client not found." };

  const invoice = await getLatestInvoiceForClient(clientId);
  const template = invoice ? pickReminderTemplate(invoice.dueDate) : "due_soon";

  try {
    await sendWhatsAppTemplate(ctx.orgId, clientId, template, {
      firstName: client.name.split(" ")[0],
      orgName: ctx.org.name,
      amount: invoice ? formatPKR(invoice.balancePaisa) : undefined,
      dueDate: invoice ? new Date(invoice.dueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : undefined,
    });
    await logActivity(ctx.orgId, "remind", `Payment reminder sent to ${client.name} on WhatsApp`);
    revalidatePath(`/app/clients/${clientId}`);
    return { error: null, message: `WhatsApp reminder queued for ${client.name}` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not queue reminder." };
  }
}

export async function archiveClientAction(clientId: string): Promise<void> {
  await requireSessionOrgContext();
  const rl = await checkRateLimit("archive_client");
  if (!rl.ok) redirect("/app/clients");
  const idParsed = idSchema.safeParse(clientId);
  if (!idParsed.success) redirect("/app/clients");
  await archiveClient(idParsed.data);
  revalidatePath("/app/clients");
  redirect("/app/clients");
}
