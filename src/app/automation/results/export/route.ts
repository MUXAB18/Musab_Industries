import { currentUser } from "@/lib/auth";
import { postResults, resultsCsv } from "@/lib/social-report";
import { pkDay } from "@/lib/social-time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await currentUser())) return new Response("Sign in first.", { status: 401 });
  const days = Math.min(365, Math.max(1, Math.floor(Number(new URL(req.url).searchParams.get("days")) || 30)));
  return new Response(resultsCsv(await postResults(days, 5000)), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="musab-social-${pkDay(new Date())}-${days}d.csv"`, "Cache-Control": "no-store" },
  });
}
