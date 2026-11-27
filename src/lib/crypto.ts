import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const authSecret = () => {
  const s = process.env.AUTH_SECRET || process.env.ADMIN_SECRET;
  if (!s || s.length < 16) throw new Error("AUTH_SECRET is missing or too short (16+ characters).");
  return s;
};
export const sign = (data: string) => createHmac("sha256", authSecret()).update(data).digest("base64url");
export const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64url")}$${scryptSync(pw, salt, 64).toString("base64url")}`;
}
export function verifyPassword(pw: string, stored: string) {
  const [kind, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  return safeEqual(scryptSync(pw, Buffer.from(salt, "base64url"), 64).toString("base64url"), hash);
}

const encKey = () => {
  const k = process.env.TOKEN_ENCRYPTION_KEY;
  if (!k || k.length < 16) throw new Error("TOKEN_ENCRYPTION_KEY is missing or too short (16+ characters).");
  return createHash("sha256").update(k).digest();
};
/** AES-256-GCM for social access tokens. */
export function encrypt(plain: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", encKey(), iv);
  const body = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), body].map((b) => b.toString("base64url")).join(".");
}
export function decrypt(token: string) {
  const [iv, tag, body] = token.split(".").map((p) => Buffer.from(p, "base64url"));
  const d = createDecipheriv("aes-256-gcm", encKey(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(body), d.final()]).toString("utf8");
}
