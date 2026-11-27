import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, users } from "@/db";
import { safeEqual, sign, verifyPassword } from "./crypto";

const NAME = "mci_session";
const HOURS = 12;

export async function signIn(email: string, password: string) {
  const [u] = await db.select().from(users).where(eq(users.email, email.trim().toLowerCase()));
  // Hash even when the address is unknown, so timing does not reveal which addresses exist.
  const ok = verifyPassword(password, u?.passwordHash ?? "scrypt$AAAAAAAAAAAAAAAAAAAAAA$AAAA");
  if (!u || !ok) return false;
  const exp = Date.now() + HOURS * 3_600_000;
  // The password hash is part of the signature, so changing a password ends old sessions.
  const value = `${u.id}.${exp}.${sign(`session:${u.id}:${exp}:${u.passwordHash}`)}`;
  (await cookies()).set(NAME, value, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1", path: "/", maxAge: HOURS * 3600 });
  return true;
}
export async function signOut() { (await cookies()).delete(NAME); }

export async function currentUser() {
  const [id, exp, mac] = ((await cookies()).get(NAME)?.value ?? "").split(".");
  if (!mac || Number(exp) < Date.now()) return null;
  const [u] = await db.select().from(users).where(eq(users.id, Number(id) || 0));
  if (!u || !safeEqual(mac, sign(`session:${u.id}:${exp}:${u.passwordHash}`))) return null;
  return { id: u.id, email: u.email, role: u.role };
}
/** Use at the top of every admin page and server action. */
export async function requireUser(role?: "owner") {
  const u = await currentUser();
  if (!u) redirect("/admin/login");
  if (role === "owner" && u.role !== "owner") redirect("/admin?denied=1");
  return u;
}
