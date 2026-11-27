/** Runs the scheduler every minute inside a long-running server. On serverless hosting set DISABLE_SCHEDULER=1 and call /api/cron. */
export async function register() {
  // The condition must wrap the import so the database code is left out of the edge bundle.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startScheduler } = await import("./lib/scheduler");
    startScheduler();
  }
}
