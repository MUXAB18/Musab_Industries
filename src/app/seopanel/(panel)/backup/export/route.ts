import { seoUser } from "@/lib/seo/auth";
import { exportAll } from "@/lib/seo/backup";
import { overview } from "@/lib/seo/overview";
import { csv, csvFile } from "@/lib/csv";
import { pkDay } from "@/lib/social-time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await seoUser())) return new Response("Sign in first.", { status: 401 });
  const day = pkDay(new Date());
  if (new URL(req.url).searchParams.get("type") === "csv") {
    const { rows } = await overview();
    return csvFile(`musab-titles-${day}.csv`, csv(["address", "page", "section", "title", "title_length", "description", "description_length", "score"],
      rows.map((r) => [r.page.path, r.page.label, r.page.section, r.e.title, r.e.title.length, r.e.description, r.e.description.length, r.score])));
  }
  return new Response(JSON.stringify(await exportAll(), null, 2), { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="musab-seo-backup-${day}.json"`, "Cache-Control": "no-store" } });
}
