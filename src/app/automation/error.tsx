"use client";
export default function AutomationError({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="a-card">
      <h1>This page could not load</h1>
      <p>Check that the database is running and up to date (<code>npm run db:start</code> then <code>npm run db:migrate</code>), then try again.</p>
      <button type="button" className="a-btn" onClick={reset}>Try again</button>
    </section>
  );
}
