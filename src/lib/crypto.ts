import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const PREFIX = "enc:v1:";

function getKey(raw = process.env.APP_ENCRYPTION_KEY): Buffer {
  if (!raw) throw new Error("APP_ENCRYPTION_KEY غير مضبوط — شغّل npm run gen:key");
  const key = /^[0-9a-f]{64}$/i.test(raw) ? Buffer.from(raw, "hex") : Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("APP_ENCRYPTION_KEY يجب أن يكون 32 بايت (base64 أو hex)");
  return key;
}

/** تشفير AES-256-GCM. الناتج: enc:v1:<iv>.<tag>.<ciphertext> (base64). */
export function encryptSecret(plain: string, rawKey?: string): string {
  const key = getKey(rawKey);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return PREFIX + [iv, tag, enc].map((b) => b.toString("base64")).join(".");
}

export function decryptSecret(payload: string, rawKey?: string): string {
  if (!payload.startsWith(PREFIX)) throw new Error("صيغة القيمة المشفّرة غير معروفة");
  const [ivB, tagB, encB] = payload.slice(PREFIX.length).split(".");
  if (!ivB || !tagB || !encB) throw new Error("قيمة مشفّرة تالفة");
  const decipher = createDecipheriv("aes-256-gcm", getKey(rawKey), Buffer.from(ivB, "base64"));
  decipher.setAuthTag(Buffer.from(tagB, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(encB, "base64")), decipher.final()]).toString(
    "utf8",
  );
}

/** إخفاء المفتاح عند العرض: يظهر آخر 4 أحرف فقط. */
export function maskSecret(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value.length <= 8) return "••••";
  return "••••••••" + value.slice(-4);
}
