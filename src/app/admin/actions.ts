"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { checkPassword, clearSession, isAdmin, setSession } from "@/lib/auth";
import { setStatus, type Status } from "@/lib/quotes";

export async function login(_: unknown, form: FormData) {
  if (!checkPassword(String(form.get("password") ?? ""))) return { error: "Wrong password." };
  await setSession();
  redirect("/admin");
}
export async function logout() { await clearSession(); redirect("/admin/login"); }
export async function updateStatus(form: FormData) {
  if (!(await isAdmin())) redirect("/admin/login");
  const status = String(form.get("status")) as Status;
  if (!["new", "contacted", "quoted", "closed"].includes(status)) return;
  await setStatus(String(form.get("id")), status);
  revalidatePath("/admin");
}
