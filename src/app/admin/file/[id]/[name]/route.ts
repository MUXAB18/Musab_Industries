import { promises as fs } from "node:fs";
import path from "node:path";
import { currentUser } from "@/lib/auth";

export const runtime = "nodejs";
const TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", svg: "application/octet-stream", pdf: "application/pdf" };

export async function GET(_: Request, { params }: { params: Promise<{ id: string; name: string }> }) {
  if (!(await currentUser())) return new Response("Unauthorized", { status: 401 });
  const { id, name } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id) || !/^[a-zA-Z0-9_.-]+$/.test(name)) return new Response("Not found", { status: 404 });
  try {
    const buf = await fs.readFile(path.join(process.cwd(), "data", "uploads", id, name));
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": TYPES[name.split(".").pop() ?? ""] ?? "application/octet-stream", "Content-Disposition": `attachment; filename="${name}"`, "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response("Not found", { status: 404 }); }
}
