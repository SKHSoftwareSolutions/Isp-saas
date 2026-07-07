import { createDecipheriv } from "node:crypto";
import { Buffer } from "node:buffer";

// Mirrors src/lib/crypto.ts's encrypt() byte layout exactly: 12-byte IV +
// 16-byte auth tag + ciphertext, all base64-encoded together. Must stay in
// sync — this is what lets the Next.js app encrypt and this Deno function
// decrypt the same PPPoE/WhatsApp secrets.

export function decrypt(encoded: string, keyBase64: string): string {
  const key = Buffer.from(keyBase64, "base64");
  const raw = Buffer.from(encoded, "base64");
  const iv = raw.subarray(0, 12);
  const tag = raw.subarray(12, 28);
  const ciphertext = raw.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return plaintext.toString("utf8");
}
