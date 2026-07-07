import { requireOwner } from "@/lib/auth";
import { listUpgradeRequestsForOrg } from "@/data/upgrade";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatPKR, timeAgo } from "@/lib/format";
import { PLANS } from "@/lib/plans";
import { UpgradeForm } from "./UpgradeForm";

const STATUS_LABEL: Record<string, string> = { pending: "Pending", approved: "Approved", rejected: "Rejected" };

export default async function UpgradePage() {
  const ctx = await requireOwner();
  const requests = await listUpgradeRequestsForOrg(ctx.orgId);

  const bankName = process.env.UPGRADE_BANK_NAME;
  const bankAccountTitle = process.env.UPGRADE_BANK_ACCOUNT_TITLE;
  const bankAccountNumber = process.env.UPGRADE_BANK_ACCOUNT_NUMBER;
  const bankIban = process.env.UPGRADE_BANK_IBAN;
  const jazzcashNumber = process.env.UPGRADE_JAZZCASH_NUMBER;
  const easypaisaNumber = process.env.UPGRADE_EASYPAISA_NUMBER;
  const easypaisaAccountTitle = process.env.UPGRADE_EASYPAISA_ACCOUNT_TITLE;
  const hasPaymentDetails = !!(bankAccountNumber || jazzcashNumber || easypaisaNumber);

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Upgrade your plan</h1>
        <p className="text-sm mt-1 text-sub">
          You&apos;re currently on {ctx.planStatus === "trial" ? "your free trial" : ctx.planStatus === "trial_expired" ? "an expired trial" : `the ${PLANS[ctx.planStatus as "basic" | "pro"]?.label ?? ctx.planStatus} plan`}.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {(Object.entries(PLANS) as [keyof typeof PLANS, (typeof PLANS)[keyof typeof PLANS]][]).map(([tier, plan]) => (
          <Card key={tier} className="p-6 flex flex-col gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">{plan.label}</h2>
              <p className="text-2xl font-bold font-display tabular-nums mt-1 text-ink">
                {formatPKR(plan.pricePaisa)}
                <span className="text-xs font-normal text-sub"> /month</span>
              </p>
            </div>
            <ul className="text-sm flex flex-col gap-1.5 text-sub">
              {plan.features.map((f) => (
                <li key={f}>• {f}</li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <Card className="p-6">
        <h2 className="font-display font-semibold text-ink mb-1">How to pay</h2>
        {hasPaymentDetails ? (
          <>
            <p className="text-xs text-sub mb-4">
              Send your payment via EasyPaisa, JazzCash, or bank transfer, then submit the details below — we review
              requests manually and upgrade your account once confirmed.
            </p>
            <div className="rounded-xl p-4 bg-teal-tint flex flex-col gap-2 text-sm">
              {bankAccountNumber && (
                <>
                  <p className="font-semibold text-teal-dark">Bank transfer</p>
                  <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-ink">
                    {bankName && (
                      <>
                        <span className="text-sub">Bank</span>
                        <span>{bankName}</span>
                      </>
                    )}
                    {bankAccountTitle && (
                      <>
                        <span className="text-sub">Account title</span>
                        <span>{bankAccountTitle}</span>
                      </>
                    )}
                    <span className="text-sub">Account number</span>
                    <span className="font-mono tabular-nums">{bankAccountNumber}</span>
                    {bankIban && (
                      <>
                        <span className="text-sub">IBAN</span>
                        <span className="font-mono tabular-nums">{bankIban}</span>
                      </>
                    )}
                  </div>
                </>
              )}
              {easypaisaNumber && (
                <>
                  <p className="font-semibold text-teal-dark mt-2">EasyPaisa</p>
                  <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-ink">
                    {easypaisaAccountTitle && (
                      <>
                        <span className="text-sub">Account title</span>
                        <span>{easypaisaAccountTitle}</span>
                      </>
                    )}
                    <span className="text-sub">Number</span>
                    <span className="font-mono tabular-nums">{easypaisaNumber}</span>
                  </div>
                </>
              )}
              {jazzcashNumber && (
                <>
                  <p className="font-semibold text-teal-dark mt-2">JazzCash</p>
                  <p className="font-mono tabular-nums text-ink">{jazzcashNumber}</p>
                </>
              )}
            </div>
          </>
        ) : (
          <p className="text-sm text-sub">
            Payment details haven&apos;t been set up yet — contact us directly to arrange an upgrade.
          </p>
        )}
      </Card>

      <Card className="p-6">
        <h2 className="font-display font-semibold text-ink mb-1">I&apos;ve made a payment</h2>
        <p className="text-xs text-sub mb-4">
          Tell us how much you sent and your transaction reference — we&apos;ll confirm and upgrade your account.
        </p>
        <UpgradeForm orgId={ctx.orgId} />
      </Card>

      {requests.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-5 py-3 bg-[#FAFCFB] border-b border-line">
            <h2 className="text-xs font-semibold uppercase text-sub tracking-wide">Your upgrade requests</h2>
          </div>
          <div className="divide-y divide-line">
            {requests.map((r) => (
              <div key={r.id} className="px-5 py-4 flex items-center gap-4">
                <div className="flex-1">
                  <p className="text-sm font-semibold text-ink">
                    {PLANS[r.requested_plan as "basic" | "pro"]?.label ?? r.requested_plan} — {formatPKR(r.amount_paisa)}
                  </p>
                  <p className="text-xs text-sub">Ref: {r.payment_reference} · {timeAgo(r.created_at)}</p>
                  {r.reviewer_note && <p className="text-xs mt-1 text-sub">Note: {r.reviewer_note}</p>}
                </div>
                <Badge status={STATUS_LABEL[r.status] ?? r.status} />
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
