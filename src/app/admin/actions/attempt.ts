// For forms built with ActionForm: show what went wrong, or go to the next page.
import { revalidatePath } from "next/cache";
import { errText, log } from "@/lib/log";
import { done } from "./util";

export async function attempt(work: () => Promise<[path: string, message: string]>): Promise<{ error: string }> {
  let next: [string, string];
  try { next = await work(); }
  catch (e) {
    const message = errText(e);
    if (!message.startsWith("Failed query")) return { error: message };
    await log("error", "admin", message);
    return { error: "The database refused that. Check the values and try again." };
  }
  revalidatePath("/", "layout");
  done(...next);
}
