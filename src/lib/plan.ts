const PLAN_LIMIT_PREFIX = "PLAN_LIMIT:";

/** Every plan-limit error raised in Postgres (see 20260707101707_plan_enforcement.sql) is prefixed this way. */
export function isPlanLimitError(message: string | null | undefined): boolean {
  return !!message?.includes(PLAN_LIMIT_PREFIX);
}

/** Strips the internal prefix so the raw Postgres message reads naturally in the UI. */
export function planLimitMessage(message: string): string {
  const idx = message.indexOf(PLAN_LIMIT_PREFIX);
  return idx === -1 ? message : message.slice(idx + PLAN_LIMIT_PREFIX.length).trim();
}
