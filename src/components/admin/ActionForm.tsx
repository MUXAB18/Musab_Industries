"use client";
import { startTransition, useActionState } from "react";

/**
 * A long form that keeps what was typed when the server refuses it.
 * The action returns an error to show, or redirects away on success.
 */
export default function ActionForm({ action, submit, className = "a-form", children }: {
  action: (data: FormData) => Promise<{ error: string }>; submit: string; className?: string; children: React.ReactNode;
}) {
  const [state, run, pending] = useActionState((_: { error: string } | null, data: FormData) => action(data), null);
  return (
    // Sent from onSubmit: a form's action prop empties the fields afterwards.
    <form className={className} onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => run(data)); }}>
      {children}
      {state?.error && !pending && <p className="a-flash bad" role="alert">{state.error}</p>}
      <button className="a-btn" disabled={pending}>{pending ? "Saving…" : submit}</button>
    </form>
  );
}
