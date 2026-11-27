import { authorized, unauthorized } from "@/lib/api";
import { runDueWork } from "@/lib/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
async function run(req: Request) {
  if (!authorized(req, process.env.CRON_SECRET)) return unauthorized();
  return Response.json({ ok: true, result: await runDueWork() });
}
export { run as GET, run as POST };
