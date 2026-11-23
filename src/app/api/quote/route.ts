import { NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { addQuote, quoteSchema } from "@/lib/quotes";

const MAX_FILES = 5, MAX_BYTES = 5 * 1024 * 1024, OK_EXT = new Set(["png", "jpg", "jpeg", "webp", "pdf", "svg"]);

export const runtime = "nodejs";
const hits = new Map<string, number[]>();

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  if (recent.length >= 5) return NextResponse.json({ ok: false, error: "Too many requests. Try again in a few minutes." }, { status: 429 });

  let body: unknown;
  let uploads: File[] = [];
  try {
    if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
      const fd = await req.formData();
      const o: Record<string, unknown> = {};
      for (const [k, val] of fd.entries()) { if (typeof val === "string") o[k] = val; }
      uploads = fd.getAll("files").filter((f): f is File => typeof f !== "string" && f.size > 0);
      body = o;
    } else body = await req.json();
  } catch { return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 }); }
  if (uploads.length > MAX_FILES) return NextResponse.json({ ok: false, error: `Attach up to ${MAX_FILES} files.` }, { status: 422 });
  for (const f of uploads) {
    const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
    if (!OK_EXT.has(ext)) return NextResponse.json({ ok: false, error: `${f.name}: use PNG, JPG, WEBP, SVG or PDF files.` }, { status: 422 });
    if (f.size > MAX_BYTES) return NextResponse.json({ ok: false, error: `${f.name} is over 5 MB.` }, { status: 422 });
  }
  const parsed = quoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Check the highlighted fields.", fields: parsed.error.flatten().fieldErrors }, { status: 422 });
  }
  if (parsed.data.website) return NextResponse.json({ ok: true }); // honeypot: pretend success
  recent.push(now); hits.set(ip, recent);
  const id = randomUUID();
  const saved: string[] = [];
  if (uploads.length) {
    const dir = path.join(process.cwd(), "data", "uploads", id);
    await fs.mkdir(dir, { recursive: true });
    for (const [i, f] of uploads.entries()) {
      const ext = f.name.split(".").pop()!.toLowerCase();
      const base = f.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 40) || "file";
      const name = `${i + 1}-${base}.${ext}`;
      await fs.writeFile(path.join(dir, name), Buffer.from(await f.arrayBuffer()));
      saved.push(name);
    }
  }
  const q = await addQuote(parsed.data, id, saved);
  return NextResponse.json({ ok: true, id: q.id }, { status: 201 });
}
