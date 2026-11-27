"use client";
export default function PanelError({ reset }: { error: Error; reset: () => void }) {
  return <div className="a-card"><h1>Something went wrong</h1><p>Check that the database is running (npm run db:start), then try again. Details are in the server log.</p><button className="a-btn" onClick={reset}>Try again</button></div>;
}
