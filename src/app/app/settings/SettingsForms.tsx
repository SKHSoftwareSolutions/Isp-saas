"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { Toast } from "@/components/ui/Toast";
import { ErrorOrUpgrade } from "@/components/ui/ErrorOrUpgrade";
import { useToast } from "@/components/ui/useToast";
import { inputClass } from "@/components/ui/input-styles";
import { LogoUploader } from "./LogoUploader";
import {
  updateOrgProfileAction,
  updateWhatsappSettingsAction,
  updateWhatsappCredentialsAction,
  updateBillingPreferencesAction,
  runRemindersNowAction,
} from "./actions";
import type { Organization } from "@/data/organizations";

const saveButtonClass =
  "w-fit px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-teal hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal";

export function SettingsForms({ org }: { org: Organization }) {
  const { message, showToast } = useToast();

  // Org profile
  const [name, setName] = useState(org.name);
  const [city, setCity] = useState(org.city);
  const [publicPageEnabled, setPublicPageEnabled] = useState(org.is_public_page_enabled);
  const [profilePending, setProfilePending] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // WhatsApp
  const [waName, setWaName] = useState(org.whatsapp_sender_name ?? "");
  const [waNumber, setWaNumber] = useState(org.whatsapp_number ?? "");
  const [waPending, setWaPending] = useState(false);
  const [waError, setWaError] = useState<string | null>(null);

  // WhatsApp Cloud API credentials
  const [waToken, setWaToken] = useState("");
  const [waPhoneNumberId, setWaPhoneNumberId] = useState(org.whatsapp_phone_number_id ?? "");
  const [waCredsConfigured, setWaCredsConfigured] = useState(Boolean(org.whatsapp_token_encrypted));
  const [waCredsPending, setWaCredsPending] = useState(false);
  const [waCredsError, setWaCredsError] = useState<string | null>(null);

  // Billing preferences
  const [dueDay, setDueDay] = useState(String(org.default_due_day));
  const [autoSuspend, setAutoSuspend] = useState(org.auto_suspend_after_days != null);
  const [autoSuspendDays, setAutoSuspendDays] = useState(String(org.auto_suspend_after_days ?? 7));
  const [thankYou, setThankYou] = useState(org.send_payment_thankyou);
  const [autoReconnect, setAutoReconnect] = useState(org.auto_reconnect_on_payment);
  const [billingPending, setBillingPending] = useState(false);
  const [billingError, setBillingError] = useState<string | null>(null);

  // Manual reminders trigger
  const [remindersPending, setRemindersPending] = useState(false);

  const onSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfilePending(true);
    const result = await updateOrgProfileAction({ name, city, isPublicPageEnabled: publicPageEnabled });
    setProfilePending(false);
    if (result.error) setProfileError(result.error);
    else showToast(result.message ?? "Saved");
  };

  const onSaveWhatsapp = async (e: React.FormEvent) => {
    e.preventDefault();
    setWaError(null);
    setWaPending(true);
    const result = await updateWhatsappSettingsAction({ whatsappSenderName: waName || null, whatsappNumber: waNumber || null });
    setWaPending(false);
    if (result.error) setWaError(result.error);
    else showToast(result.message ?? "Saved");
  };

  const onSaveWhatsappCreds = async (e: React.FormEvent) => {
    e.preventDefault();
    setWaCredsError(null);
    setWaCredsPending(true);
    const result = await updateWhatsappCredentialsAction({ whatsappToken: waToken, whatsappPhoneNumberId: waPhoneNumberId });
    setWaCredsPending(false);
    if (result.error) {
      setWaCredsError(result.error);
      return;
    }
    setWaToken("");
    setWaCredsConfigured(true);
    showToast(result.message ?? "Saved");
  };

  const onRunRemindersNow = async () => {
    setRemindersPending(true);
    const result = await runRemindersNowAction();
    setRemindersPending(false);
    if (result.error) showToast(result.error);
    else showToast(result.message ?? "Done");
  };

  const onSaveBilling = async (e: React.FormEvent) => {
    e.preventDefault();
    setBillingError(null);
    setBillingPending(true);
    const result = await updateBillingPreferencesAction({
      defaultDueDay: Number(dueDay),
      autoSuspendAfterDays: autoSuspend ? Number(autoSuspendDays) : null,
      sendPaymentThankyou: thankYou,
      autoReconnectOnPayment: autoReconnect,
    });
    setBillingPending(false);
    if (result.error) setBillingError(result.error);
    else showToast(result.message ?? "Saved");
  };

  return (
    <div className="flex flex-col gap-5">
      <Card className="p-6">
        <h2 className="font-display font-semibold text-ink mb-1">Organization profile</h2>
        <p className="text-xs text-sub mb-4">Your ISP&apos;s name, city and logo, shown across the app and on invoices.</p>
        <div className="mb-4">
          <LogoUploader orgId={org.id} currentLogoUrl={org.logo_url} onSaved={showToast} />
        </div>
        <form onSubmit={onSaveProfile} className="flex flex-col gap-4 max-w-md">
          <Field label="ISP name">
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="City">
            <input className={inputClass} value={city} onChange={(e) => setCity(e.target.value)} />
          </Field>

          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              className="accent-teal"
              checked={publicPageEnabled}
              onChange={(e) => setPublicPageEnabled(e.target.checked)}
            />
            Show a public page for {org.name || "your ISP"} at /isp/{org.slug}
          </label>
          {publicPageEnabled && (
            <a href={`/isp/${org.slug}`} target="_blank" rel="noreferrer" className="text-xs font-semibold text-teal -mt-2">
              View your public page →
            </a>
          )}

          <ErrorOrUpgrade error={profileError} />
          <button type="submit" className={saveButtonClass} disabled={profilePending}>
            {profilePending ? "Saving…" : "Save profile"}
          </button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="font-display font-semibold text-ink mb-1">WhatsApp sender</h2>
        <p className="text-xs text-sub mb-4">Shown on invoices and in the messages your clients receive.</p>
        <form onSubmit={onSaveWhatsapp} className="flex flex-col gap-4 max-w-md">
          <Field label="Sender name">
            <input className={inputClass} placeholder="e.g. Rabta Networks" value={waName} onChange={(e) => setWaName(e.target.value)} />
          </Field>
          <Field label="WhatsApp number">
            <input className={inputClass} placeholder="03XX-XXXXXXX" value={waNumber} onChange={(e) => setWaNumber(e.target.value)} />
          </Field>
          {waError && <p className="text-xs text-red">{waError}</p>}
          <button type="submit" className={saveButtonClass} disabled={waPending}>
            {waPending ? "Saving…" : "Save WhatsApp settings"}
          </button>
        </form>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-1">
          <h2 className="font-display font-semibold text-ink">WhatsApp Cloud API</h2>
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
              waCredsConfigured ? "bg-green-bg text-green" : "bg-amber-bg text-amber"
            }`}
          >
            {waCredsConfigured ? "Connected" : "Dry-run mode"}
          </span>
        </div>
        <p className="text-xs text-sub mb-4">
          {waCredsConfigured
            ? "Reminders, receipts and notices send for real through your own WhatsApp Business number — never shared with other ISPs on Rabta."
            : "No credentials yet — messages are logged (not sent) so nothing blocks while you set this up. Once connected, every message goes out from your own WhatsApp Business number, not a shared one. See docs/whatsapp-setup.md."}
        </p>
        <form onSubmit={onSaveWhatsappCreds} className="flex flex-col gap-4 max-w-md">
          <Field label="Access token">
            <input
              type="password"
              className={inputClass}
              placeholder={waCredsConfigured ? "•••••••••••••••• (unchanged)" : "Paste your permanent access token"}
              value={waToken}
              onChange={(e) => setWaToken(e.target.value)}
            />
          </Field>
          <Field label="Phone number ID">
            <input
              className={`${inputClass} tabular-nums`}
              placeholder="e.g. 123456789012345"
              value={waPhoneNumberId}
              onChange={(e) => setWaPhoneNumberId(e.target.value)}
            />
          </Field>
          {waCredsError && <p className="text-xs text-red">{waCredsError}</p>}
          <button type="submit" className={saveButtonClass} disabled={waCredsPending}>
            {waCredsPending ? "Saving…" : "Save WhatsApp Cloud API credentials"}
          </button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="font-display font-semibold text-ink mb-1">Billing preferences</h2>
        <p className="text-xs text-sub mb-4">Defaults used when generating invoices and following up on non-payment.</p>
        <form onSubmit={onSaveBilling} className="flex flex-col gap-4 max-w-md">
          <Field label="Default due day">
            <select className={inputClass} value={dueDay} onChange={(e) => setDueDay(e.target.value)}>
              {[1, 5, 10, 15, 20, 25].map((d) => (
                <option key={d} value={d}>
                  {d} of every month
                </option>
              ))}
            </select>
          </Field>

          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" className="accent-teal" checked={autoSuspend} onChange={(e) => setAutoSuspend(e.target.checked)} />
            Auto-suspend overdue clients
          </label>
          {autoSuspend && (
            <Field label="Days overdue before auto-suspend">
              <input
                type="number"
                min="1"
                className={`${inputClass} tabular-nums`}
                value={autoSuspendDays}
                onChange={(e) => setAutoSuspendDays(e.target.value)}
              />
            </Field>
          )}

          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" className="accent-teal" checked={autoReconnect} onChange={(e) => setAutoReconnect(e.target.checked)} />
            Auto-reconnect clients when their invoice is fully paid
          </label>

          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" className="accent-teal" checked={thankYou} onChange={(e) => setThankYou(e.target.checked)} />
            Send a thank-you message after payment
          </label>

          <ErrorOrUpgrade error={billingError} />
          <button type="submit" className={saveButtonClass} disabled={billingPending}>
            {billingPending ? "Saving…" : "Save billing preferences"}
          </button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="font-display font-semibold text-ink mb-1">Reminders</h2>
        <p className="text-xs text-sub mb-4">
          Reminders run automatically every day at 10am. Use this if you don&apos;t want to wait —
          it checks your clients right now and sends anyone who&apos;s due soon or overdue.
        </p>
        <button
          type="button"
          onClick={onRunRemindersNow}
          disabled={remindersPending}
          className={saveButtonClass}
        >
          {remindersPending ? "Checking clients…" : "Run reminders now"}
        </button>
      </Card>

      <Toast message={message} />
    </div>
  );
}
