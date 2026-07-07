const REDACTED_KEYS = /password|token|secret|app_secret|access_token|api_key/i;

function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [
        k,
        REDACTED_KEYS.test(k) ? "[redacted]" : redact(v),
      ]),
    );
  }
  return value;
}

type LogLevel = "info" | "warn" | "error";

/**
 * Structured JSON logging for server actions and route handlers — one JSON
 * object per line so it's parseable by any log aggregator. Any field whose
 * key looks like a secret (password, token, secret, api_key, ...) is
 * automatically redacted, so PPPoE passwords and WhatsApp/Resend tokens can
 * never leak into logs even if a call site passes the whole record.
 */
function log(level: LogLevel, event: string, fields: Record<string, unknown> = {}) {
  const entry = {
    level,
    event,
    time: new Date().toISOString(),
    ...(redact(fields) as Record<string, unknown>),
  };
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  info: (event: string, fields?: Record<string, unknown>) => log("info", event, fields),
  warn: (event: string, fields?: Record<string, unknown>) => log("warn", event, fields),
  error: (event: string, fields?: Record<string, unknown>) => log("error", event, fields),
};
