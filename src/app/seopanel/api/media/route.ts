// Picture upload and list for the SEO panel. Signed-in team members only.
import { revalidatePath } from "next/cache";
import { seoUser } from "@/lib/seo/auth";
import { stored, upload } from "@/lib/seo/media";
import { MAX_MEDIA } from "@/lib/seo/media-types";
import { readable } from "../../actions/run";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const refuse = (error: string, status: number) => Response.json({ ok: false, error }, { status });

export async function GET() {
  if (!(await seoUser())) return refuse("Sign in again.", 401);
  return Response.json((await stored()).slice(0, 300).map(({ url, name }) => ({ url, name })));
}
export async function POST(req: Request) {
  const user = await seoUser();
  if (!user) return refuse("Sign in again, then retry.", 401);
  // Browsers always send Origin on a cross-site post; it must be this site.
  const origin = req.headers.get("origin"), host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== host)) return refuse("Uploads must come from this site.", 403);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_MEDIA + 100_000) return refuse("That picture is over 10 MB.", 413);
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return refuse("Choose a picture.", 422);
  try {
    const media = await upload(file.name, Buffer.from(await file.arrayBuffer()), user.email);
    revalidatePath("/seopanel", "layout");
    return Response.json({ ok: true, media }, { status: 201 });
  } catch (e) { return refuse(await readable(e), 422); }
}
