// The SEO panel's own sign-in: the same team accounts, a separate session. Signing in to one panel does not open the other.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, users } from "@/db";
import { safeEqual, sign, verifyPassword } from "@/lib/crypto";

const NAME = "mci_seo";
const HOURS = 12;
const mac = (id: number, exp: number | string, hash: string) => sign(`seo-session:${id}:${exp}:${hash}`);

export async function signInSeo(email: string, password: string) {
  const [u] = await db.select().from(users).where(eq(users.email, email.trim().toLowerCase()));
  // Hash even when the address is unknown, so timing does not reveal which addresses exist.
  const ok = verifyPassword(password, u?.passwordHash ?? "scrypt$AAAAAAAAAAAAAAAAAAAAAA$AAAA");
  if (!u || !ok) return false;
  const exp = Date.now() + HOURS * 3_600_000;
  (await cookies()).set(NAME, `${u.id}.${exp}.${mac(u.id, exp, u.passwordHash)}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1", path: "/", maxAge: HOURS * 3600 });
  return true;
}
export async function signOutSeo() { (await cookies()).delete(NAME); }

export async function seoUser() {
  const [id, exp, given] = ((await cookies()).get(NAME)?.value ?? "").split(".");
  if (!given || Number(exp) < Date.now()) return null;
  const [u] = await db.select().from(users).where(eq(users.id, Number(id) || 0));
  if (!u || !safeEqual(given, mac(u.id, exp, u.passwordHash))) return null;
  return { id: u.id, email: u.email, owner: u.role === "owner" };
}
/** Use at the top of every panel page and action. `owner` is for screens that can add code to the website. */
export async function requireSeo(owner?: "owner") {
  const u = await seoUser();
  if (!u) redirect("/seopanel/login");
  if (owner && !u.owner) redirect("/seopanel?denied=1");
  return u;
}
export const safeSeoNext = (v: unknown) => (typeof v === "string" && /^\/seopanel(\/[a-z0-9/-]*)?$/.test(v) ? v : "/seopanel");
