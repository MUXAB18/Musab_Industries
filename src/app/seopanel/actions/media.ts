"use server";
import { requireSeo } from "@/lib/seo/auth";
import { addAddress, remove, scan } from "@/lib/seo/media";
import { str } from "@/app/admin/actions/util";
import { run } from "./run";

const back = (form: FormData) => { const v = str(form, "back"); return /^\/seopanel\/media(\?[A-Za-z0-9=&_%.+-]*)?$/.test(v) ? v : "/seopanel/media"; };

export async function addMediaAddress(form: FormData) {
  const user = await requireSeo();
  await run(back(form), async () => { await addAddress(str(form, "url"), str(form, "name"), user.email); return "Picture added."; });
}
export async function deleteSeoMedia(form: FormData) {
  const user = await requireSeo();
  await run(back(form), async () => { await remove(Number(form.get("id")) || 0, user.email); return "Picture deleted."; });
}
export async function scanSite() {
  const user = await requireSeo();
  await run("/seopanel/media", () => scan(user.email));
}
