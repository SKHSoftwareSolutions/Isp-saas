// Client-side PPPoE credential suggestions for the Add Client "Generate"
// button — the plaintext never leaves the browser except in the form
// submission itself, which the server action encrypts before storing.

export function slugifyName(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter(Boolean)
      .join(".") || "client"
  );
}

export function randomDigits(count: number): string {
  return Array.from({ length: count }, () => Math.floor(Math.random() * 10)).join("");
}

// Excludes visually ambiguous characters (0/O, 1/l/I).
const PASSWORD_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

export function generatePassword(length = 10): string {
  return Array.from({ length }, () => PASSWORD_CHARS[Math.floor(Math.random() * PASSWORD_CHARS.length)]).join("");
}

export function generateUsername(name: string): string {
  return `${slugifyName(name)}${randomDigits(3)}`;
}

export function formatCnicDisplay(rawDigits: string): string {
  const d = rawDigits.replace(/\D/g, "").slice(0, 13);
  if (d.length <= 5) return d;
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`;
}
