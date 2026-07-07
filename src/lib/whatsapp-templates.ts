export type WhatsAppTemplate =
  | "due_soon"
  | "overdue_gentle"
  | "overdue_firm"
  | "payment_received"
  | "suspension_notice"
  | "reconnection_notice";

export type TemplateParams = {
  firstName: string;
  orgName: string;
  amount?: string;
  dueDate?: string;
  remaining?: string;
};

/**
 * Respectful Urdu-English tone matching the design reference's WhatsApp log.
 * Also doubles as the Meta template's approved body text — see
 * docs/whatsapp-setup.md for how these map to templates registered with Meta.
 */
export function renderTemplate(template: WhatsAppTemplate, params: TemplateParams): string {
  switch (template) {
    case "due_soon":
      return `Reminder: ${params.firstName} sahab, your ${params.orgName} bill of ${params.amount} is due on ${params.dueDate}. Please pay on time to avoid any interruption. Shukriya!`;
    case "overdue_gentle":
      return `${params.firstName} sahab, your bill of ${params.amount} was due on ${params.dueDate} and is still pending. Please clear it at your earliest convenience — ${params.orgName}.`;
    case "overdue_firm":
      return `${params.firstName} sahab, your payment of ${params.amount} (due ${params.dueDate}) is now significantly overdue. Kindly clear your dues soon to avoid a service pause. — ${params.orgName}`;
    case "payment_received":
      return params.remaining
        ? `Shukriya ${params.firstName} sahab! We received ${params.amount}. ${params.remaining} is still pending on your account.`
        : `Shukriya ${params.firstName} sahab! We received your payment of ${params.amount}. Your account is fully cleared. — ${params.orgName}`;
    case "suspension_notice":
      return `${params.firstName} sahab, your connection has been paused due to non-payment. Please clear your dues to restore service — we're happy to help. — ${params.orgName}`;
    case "reconnection_notice":
      return `Good news ${params.firstName} sahab! Your connection has been restored. Thank you for clearing your dues. — ${params.orgName}`;
  }
}
