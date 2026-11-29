// Picture upload for the automation pages. Signed-in admins only.
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/auth";
import { businessId } from "@/lib/leads";
import { MAX_UPLOAD, saveMedia } from "@/lib/social-media";
import { isSlug } from "@/config/businesses";
import { errText, log } from "@/lib/log";

export const runtime = "nodejs";
const refuse = (error: string, status: number) => Response.json({ ok: false, error }, { status });

export async function POST(req: Request) {
  if (!(await currentUser())) return refuse("Sign in again, then retry.", 401);
  // Browsers always send Origin on a cross-site post; it must be this site.
  const origin = req.headers.get("origin"), host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== host)) return refuse("Uploads must come from this site.", 403);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_UPLOAD + 100_000) return refuse("That picture is over 4 MB.", 413);
  const data = await req.formData().catch(() => null);
  const file = data?.get("file"), business = String(data?.get("business") ?? "");
  if (!(file instanceof File)) return refuse("Choose a picture.", 422);
  if (!isSlug(business)) return refuse("Choose a category.", 422);
  try {
    const media = await saveMedia(await businessId(business), file.name, Buffer.from(await file.arrayBuffer()), String(data?.get("alt") ?? "") || null);
    revalidatePath("/automation", "layout");
    return Response.json({ ok: true, media: { ...media, business } }, { status: 201 });
  } catch (e) {
    const message = errText(e);
    if (!message.startsWith("Failed query")) return refuse(message, 422);
    await log("error", "media", message);
    return refuse("Could not save the picture. Try again.", 500);
  }
}
