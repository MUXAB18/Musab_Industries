import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const NAME = "mci_admin";
const secret = () => process.env.ADMIN_SECRET ?? "";
const token = () => createHmac("sha256", secret()).update("admin-session").digest("hex");

export function checkPassword(input: string) {
  const pw = process.env.ADMIN_PASSWORD ?? "";
  if (!pw || !secret()) return false;
  const a = Buffer.from(input), b = Buffer.from(pw);
  return a.length === b.length && timingSafeEqual(a, b);
}
export async function setSession() {
  (await cookies()).set(NAME, token(), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 8 });
}
export async function clearSession() { (await cookies()).delete(NAME); }
export async function isAdmin() {
  if (!secret()) return false;
  const v = (await cookies()).get(NAME)?.value ?? "";
  const t = token();
  return v.length === t.length && timingSafeEqual(Buffer.from(v), Buffer.from(t));
}
