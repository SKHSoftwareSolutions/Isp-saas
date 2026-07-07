import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { requireSessionOrgContext } from "@/lib/auth";
import { getInvoiceWithBalance } from "@/data/invoices";
import { getClient } from "@/data/clients";
import { listPaymentsForInvoice } from "@/data/payments";
import { getOrganization } from "@/data/organizations";
import { InvoiceDocument } from "@/lib/pdf/InvoiceDocument";
import { formatCnicDisplay } from "@/lib/pppoe";
import { idSchema } from "@/lib/validators/common";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireSessionOrgContext();
  const { id: rawId } = await params;
  const idParsed = idSchema.safeParse(rawId);
  if (!idParsed.success) return NextResponse.json({ error: "Invalid invoice" }, { status: 400 });
  const id = idParsed.data;

  const invoice = await getInvoiceWithBalance(id);
  if (!invoice) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

  const [client, payments, org] = await Promise.all([
    getClient(invoice.clientId),
    listPaymentsForInvoice(id),
    getOrganization(ctx.orgId),
  ]);

  const period = new Date(invoice.dueDate).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const buffer = await renderToBuffer(
    <InvoiceDocument
      orgName={org?.name ?? "Rabta"}
      clientName={client?.name ?? "Client"}
      cnic={client?.cnic ? formatCnicDisplay(client.cnic) : null}
      period={period}
      amountPaisa={invoice.amountPaisa}
      payments={payments.map((p) => ({
        date: new Date(p.paid_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
        method: p.method.replace("_", " "),
        amountPaisa: p.amount_paisa,
      }))}
      balancePaisa={invoice.balancePaisa}
      whatsappNumber={org?.whatsapp_number ?? null}
    />,
  );

  return new NextResponse(buffer as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="invoice-${id}.pdf"`,
    },
  });
}
