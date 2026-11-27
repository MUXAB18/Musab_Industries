import { runDueWork } from "./jobs";

export function startScheduler() {
  if (process.env.DISABLE_SCHEDULER === "1" || !process.env.DATABASE_URL) return;
  const g = globalThis as unknown as { _tick?: NodeJS.Timeout; _busy?: boolean };
  if (g._tick) return;
  g._tick = setInterval(async () => {
    if (g._busy) return;
    g._busy = true;
    try { await runDueWork(); } catch (e) { console.error("[scheduler]", e instanceof Error ? e.message : e); } finally { g._busy = false; }
  }, 60_000);
}
