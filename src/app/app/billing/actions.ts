"use server";

import { revalidatePath } from "next/cache";
import { requireSessionOrgContext } from "@/lib/auth";
import { recordPaymentSchema, generateInvoicesSchema } from "@/lib/validators/billing";
import { recordPayment } from "@/data/payments";
import { getInvoiceWithBalance, generateMonthlyInvoices } from "@/data/invoices";
import { getClient } from "@/data/clients";
import { getRouter } from "@/data/routers";
import { queuePendingRouterAction } from "@/data/pendingRouterActions";
import { logActivity } from "@/data/activity";
import { mikrotik, RouterUnreachableError } from "@/lib/mikrotik";
import { sendWhatsAppTemplate } from "@/lib/whatsapp";
import { getOrganization } from "@/data/organizations";
import { formatPKR } from "@/lib/format";
import { checkRateLimit } from "@/lib/rate-limit";

export type ActionState = { error: string | null; message?: string };

export async function recordPaymentAction(input: unknown): Promise<ActionState> {
  const ctx = await requireSessionOrgContext();
  const rl = await checkRateLimit("record_payment");
  if (!rl.ok) return { error: rl.error };
  const parsed = recordPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the amount and method." };
  }
  const { invoiceId, amountPaisa, method } = parsed.data;

  const invoice = await getInvoiceWithBalance(invoiceId);
  if (!invoice) return { error: "Invoice not found." };
  if (amountPaisa > invoice.balancePaisa) {
    return { error: `Amount can't be more than the remaining ${formatPKR(invoice.balancePaisa)}.` };
  }

  try {
    const result = await recordPayment(ctx.orgId, invoiceId, amountPaisa, method);
    const client = await getClient(result.clientId);

    if (result.reconnected && client?.username) {
      const router = client.router_id ? await getRouter(client.router_id) : null;
      if (router) {
        try {
          await mikrotik.enableUser(
            {
              host: router.host,
              apiPort: router.api_port,
              apiUsername: router.api_username,
              apiPasswordEncrypted: router.api_password_encrypted,
              allowSelfSignedCert: router.allow_self_signed_cert,
            },
            client.username,
          );
        } catch (routerErr) {
          if (!(routerErr instanceof RouterUnreachableError)) throw routerErr;
          await queuePendingRouterAction(ctx.orgId, router.id, client.id, client.username, "enable", routerErr.message);
        }
      }
    }

    const cleared = amountPaisa >= invoice.balancePaisa;
    await logActivity(
      ctx.orgId,
      cleared ? "paid" : "partial",
      cleared
        ? `${client?.name ?? "Client"} paid ${formatPKR(amountPaisa)} via ${method} — invoice cleared`
        : `${client?.name ?? "Client"} made a partial payment of ${formatPKR(amountPaisa)}`,
    );

    const org = await getOrganization(ctx.orgId);
    if (org?.send_payment_thankyou && client) {
      const remainingAfter = invoice.balancePaisa - amountPaisa;
      await sendWhatsAppTemplate(ctx.orgId, client.id, "payment_received", {
        firstName: client.name.split(" ")[0],
        orgName: ctx.org.name,
        amount: formatPKR(amountPaisa),
        remaining: remainingAfter > 0 ? formatPKR(remainingAfter) : undefined,
      });
    }

    revalidatePath("/app/billing");
    revalidatePath("/app/clients");
    if (client) revalidatePath(`/app/clients/${client.id}`);
    revalidatePath("/app");

    return {
      error: null,
      message: cleared
        ? `${formatPKR(amountPaisa)} recorded — invoice cleared`
        : `${formatPKR(amountPaisa)} recorded — ${formatPKR(invoice.balancePaisa - amountPaisa)} still pending`,
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not record payment." };
  }
}

export async function generateInvoicesAction(input: unknown): Promise<ActionState & { count?: number }> {
  const ctx = await requireSessionOrgContext();
  const rl = await checkRateLimit("generate_invoices", { max: 10, windowSeconds: 60 });
  if (!rl.ok) return { error: rl.error };
  const parsed = generateInvoicesSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid period." };

  try {
    const count = await generateMonthlyInvoices(ctx.orgId, parsed.data.year, parsed.data.month);
    revalidatePath("/app/billing");
    revalidatePath("/app");
    return {
      error: null,
      count,
      message:
        count > 0
          ? `${count} invoice${count === 1 ? "" : "s"} generated`
          : "All active clients are already billed for this period",
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not generate invoices." };
  }
}
