import { redirect } from "next/navigation";

export const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export const num = (f: FormData, k: string) => { const v = str(f, k); return v === "" || !Number.isFinite(Number(v)) ? null : Number(v); };
/** Back to a page with a short confirmation or error. */
export function done(path: string, msg: string, bad = false): never {
  const [base, query = ""] = path.split("?");
  const p = new URLSearchParams(query);
  p.delete("msg"); p.delete("error");
  p.set(bad ? "error" : "msg", msg.slice(0, 400));
  redirect(`${base}?${p}`);
}
/** datetime-local values are entered in Pakistan time. */
export const pkTime = (v: string) => { const d = v ? new Date(`${v}:00+05:00`) : null; return d && !Number.isNaN(+d) ? d : null; };
