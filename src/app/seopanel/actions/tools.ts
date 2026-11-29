"use server";
import { requireSeo } from "@/lib/seo/auth";
import { restorePage } from "@/lib/seo/store";
import { importAll } from "@/lib/seo/backup";
import { attempt } from "@/app/admin/actions/attempt";
import { run } from "./run";

export async function restore(form: FormData) {
  const user = await requireSeo();
  await run("/seopanel/activity", async () => `Restored the earlier settings of ${await restorePage(Number(form.get("id")) || 0, user.email)}.`);
}
/** Owner only: a backup can carry custom code and hide the whole website. */
export async function importBackup(form: FormData) {
  const user = await requireSeo("owner");
  return attempt(async () => {
    const file = form.get("file");
    if (!(file instanceof File) || !file.size) throw new Error("Choose the backup file.");
    if (file.size > 3_800_000) throw new Error("That file is over 3.8 MB.");
    if (form.get("sure") !== "on") throw new Error("Tick the box to confirm that matching settings will be replaced.");
    return ["/seopanel/backup", `Imported ${await importAll(await file.text(), user.email)}.`];
  });
}
