"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { safeSeoNext, signInSeo, signOutSeo } from "@/lib/seo/auth";
import { allow, clientIp, errText, log } from "@/lib/log";

export async function seoLogin(_: unknown, form: FormData) {
  const email = String(form.get("email") ?? "");
  try {
    const ip = clientIp(await headers());
    // By address and by account, so changing network does not reset the count for one account.
    if (!(await allow(`seo-login:${ip}`, 8, 15)) || !(await allow(`seo-login:${email.trim().toLowerCase().slice(0, 160)}`, 12, 15))) return { error: "Too many attempts. Wait 15 minutes and try again." };
    if (!(await signInSeo(email, String(form.get("password") ?? "")))) {
      await log("warn", "seo-auth", `Failed sign-in from ${ip}`);
      return { error: "Wrong email or password." };
    }
  } catch (e) {
    await log("error", "seo-auth", errText(e));
    return { error: "Cannot sign in right now. Check that the database is running." };
  }
  redirect(safeSeoNext(form.get("next")));
}
export async function seoLogout() { await signOutSeo(); redirect("/seopanel/login"); }
