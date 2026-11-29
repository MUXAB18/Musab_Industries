// Shared by the panel's actions: do the work, refresh the website, say what happened.
import { revalidatePath } from "next/cache";
import { errText, log } from "@/lib/log";
import { done } from "@/app/admin/actions/util";

export async function readable(e: unknown) {
  const message = errText(e);
  if (!message.startsWith("Failed query")) return message;
  await log("error", "seo", message);
  return "The database refused that. Check the values and try again.";
}
export const refresh = () => revalidatePath("/", "layout");
/** For plain forms: back to the page with a message. */
export async function run(path: string, work: () => Promise<string>): Promise<never> {
  let message: string, bad = false;
  try { message = await work(); } catch (e) { message = await readable(e); bad = true; }
  refresh();
  done(path, message, bad);
}
export type Result = { ok: boolean; message: string };
/** For editors that stay on the page and keep what was typed. */
export async function result(work: () => Promise<string>): Promise<Result> {
  try { const message = await work(); refresh(); return { ok: true, message }; }
  catch (e) { return { ok: false, message: await readable(e) }; }
}
