import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { requireSessionOrgContext } from "@/lib/auth";
import { getPayment } from "@/data/payments";
import { getInvoice } from "@/data/invoices";
import { getClient } from "@/data/clients";
import { getOrganization } from "@/data/organizations";
import { ReceiptDocument } from "@/lib/pdf/ReceiptDocument";
import { idSchema } from "@/lib/validators/common";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireSessionOrgContext();
  const { id: rawId } = await params;
  const idParsed = idSchema.safeParse(rawId);
  if (!idParsed.success) return NextResponse.json({ error: "Invalid payment" }, { status: 400 });
  const id = idParsed.data;

  const payment = await getPayment(id);
  if (!payment) return NextResponse.json({ error: "Payment not found" }, { status: 404 });

  const invoice = await getInvoice(payment.invoice_id);
  const [client, org] = await Promise.all([
    invoice ? getClient(invoice.client_id) : Promise.resolve(null),
    getOrganization(ctx.orgId),
  ]);

  const buffer = await renderToBuffer(
    <ReceiptDocument
      orgName={org?.name ?? "Rabta"}
      receiptNumber={payment.receipt_number}
      clientName={client?.name ?? "Client"}
      paidAt={new Date(payment.paid_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
      method={payment.method.replace("_", " ")}
      amountPaisa={payment.amount_paisa}
      whatsappNumber={org?.whatsapp_number ?? null}
    />,
  );

  return new NextResponse(buffer as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="receipt-${id}.pdf"`,
    },
  });
}
