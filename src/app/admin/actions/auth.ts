"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { safeNext, signIn, signOut } from "@/lib/auth";
import { allow, clientIp, errText, log } from "@/lib/log";

export async function login(_: unknown, form: FormData) {
  const email = String(form.get("email") ?? "");
  let ok = false;
  try {
    const ip = clientIp(await headers());
    if (!(await allow(`login:${ip}`, 10, 15))) return { error: "Too many attempts. Wait 15 minutes and try again." };
    ok = await signIn(email, String(form.get("password") ?? ""));
    if (!ok) await log("warn", "auth", `Failed sign-in from ${ip}`);
  } catch (e) {
    await log("error", "auth", errText(e));
    return { error: "Cannot sign in right now. Check that the database is running." };
  }
  if (!ok) return { error: "Wrong email or password." };
  redirect(safeNext(form.get("next")));
}
export async function logout() { await signOut(); redirect("/admin/login"); }
