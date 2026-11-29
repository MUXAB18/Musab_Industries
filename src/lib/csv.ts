/** A cell that a spreadsheet cannot mistake for a formula. */
const cell = (v: unknown) => {
  let s = v instanceof Date ? v.toISOString() : String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const csv = (head: readonly string[], rows: unknown[][]) =>
  [head.join(","), ...rows.map((r) => r.map(cell).join(","))].join("\r\n") + "\r\n";
export const csvFile = (name: string, body: string) =>
  new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" } });
