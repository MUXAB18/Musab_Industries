import { NextResponse, after } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { quoteSchema } from "@/lib/forms";
import { createLead } from "@/lib/leads";
import { processDueJobs } from "@/lib/followups";
import { allow, clientIp, errText, log } from "@/lib/log";
import { businesses, businessFromHost } from "@/config/businesses";

const MAX_FILES = 5, MAX_BYTES = 5 * 1024 * 1024, OK_EXT = new Set(["png", "jpg", "jpeg", "webp", "pdf", "svg"]);
export const runtime = "nodejs";
const fail = (error: string, status: number, fields?: object) => NextResponse.json({ ok: false, error, fields }, { status });

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_FILES * MAX_BYTES + 100_000) return fail("The attachments are too large.", 413);
  let body: Record<string, unknown>;
  let uploads: File[] = [];
  try {
    if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
      const fd = await req.formData();
      body = {};
      for (const [k, val] of fd.entries()) if (typeof val === "string") body[k] = val;
      uploads = fd.getAll("files").filter((f): f is File => typeof f !== "string" && f.size > 0);
    } else body = await req.json();
    if (!body || typeof body !== "object") throw new Error("not an object");
  } catch { return fail("Invalid request.", 400); }

  if (uploads.length > MAX_FILES) return fail(`Attach up to ${MAX_FILES} files.`, 422);
  for (const f of uploads) {
    if (!OK_EXT.has(f.name.split(".").pop()?.toLowerCase() ?? "")) return fail(`${f.name}: use PNG, JPG, WEBP, SVG or PDF files.`, 422);
    if (f.size > MAX_BYTES) return fail(`${f.name} is over 5 MB.`, 422);
  }
  const own = businessFromHost(req.headers.get("host"));
  const parsed = quoteSchema.safeParse({ ...(own ? { business: own } : {}), ...body });
  if (!parsed.success) return fail("Check the highlighted fields.", 422, parsed.error.flatten().fieldErrors);
  const data = parsed.data;
  if (data.fax) return NextResponse.json({ ok: true }); // honeypot: pretend success
  const allowed = [...businesses[data.business].categories.map((c) => c.label), "Private label and OEM", "Other"];
  if (!allowed.includes(data.category)) return fail("Check the highlighted fields.", 422, { category: ["Pick a product type from the list."] });

  try {
    if (!(await allow(`quote:${clientIp(req.headers)}`, 5, 10))) return fail("Too many requests. Try again in a few minutes.", 429);
    let files: { dir: string; names: string[] } | undefined;
    if (uploads.length) {
      const dir = randomUUID(), root = path.join(process.cwd(), "data", "uploads", dir);
      await fs.mkdir(root, { recursive: true });
      const names: string[] = [];
      for (const [i, f] of uploads.entries()) {
        const ext = f.name.split(".").pop()!.toLowerCase();
        const base = f.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 40) || "file";
        names.push(`${i + 1}-${base}.${ext}`);
        await fs.writeFile(path.join(root, names[i]), Buffer.from(await f.arrayBuffer()));
      }
      files = { dir, names };
    }
    const lead = await createLead(data, files);
    // Alert and auto reply go out right after the response. The scheduler retries anything that fails.
    after(() => processDueJobs(lead.id).catch((e) => log("error", "jobs", errText(e))));
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    await log("error", "quote", errText(e));
    return fail("We could not save your request. Please try again shortly or email us.", 503);
  }
}
