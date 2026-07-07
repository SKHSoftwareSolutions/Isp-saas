/** Formats an integer paisa amount (rupees × 100) as a PKR string, e.g. `Rs 2,500`. */
export function formatPKR(paisa: number): string {
  const rupees = Math.round(paisa) / 100;
  return `Rs ${rupees.toLocaleString("en-PK")}`;
}

/** "Imran Aslam" -> "IA", falls back to the first two characters for single words/emails. */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/** Relative time for activity feeds, e.g. "12 min ago", "Yesterday", "3 days ago". */
export function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr${diffHr === 1 ? "" : "s"} ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 7) return `${diffDay} days ago`;
  return new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "short" });
}

export type PasswordStrength = { label: "Weak" | "Fair" | "Good" | "Strong"; score: 0 | 1 | 2 | 3 };

/** A rough client-side hint only — the real minimum-length check happens in the Zod schema. */
export function getPasswordStrength(password: string): PasswordStrength {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;

  const capped = Math.min(score, 3) as 0 | 1 | 2 | 3;
  const labels: Record<0 | 1 | 2 | 3, PasswordStrength["label"]> = {
    0: "Weak",
    1: "Fair",
    2: "Good",
    3: "Strong",
  };
  return { label: labels[capped], score: capped };
}
