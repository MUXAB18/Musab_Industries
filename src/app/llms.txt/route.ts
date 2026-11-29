import { autoLlms } from "@/lib/seo/llms";
import { getGlobal, getLlms } from "@/lib/seo/store";

export const dynamic = "force-dynamic";
export async function GET() {
  const own = (await getGlobal()).hideSite ? "" : await getLlms();
  return new Response(own || (await autoLlms()), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}
