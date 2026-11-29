"use client";
import { useCallback, useEffect, useState, useTransition } from "react";
import type { Result } from "@/app/seopanel/actions/run";

/** Saving for the editors: ⌘S, a message, and a warning before unsaved work is closed. */
export function useSave(dirty: boolean, save: () => Promise<Result>, done: () => void = () => {}) {
  const [message, setMessage] = useState<Result | null>(null);
  const [busy, start] = useTransition();
  const submit = useCallback((work: () => Promise<Result> = save, after: () => void = done) => start(async () => {
    const r = await work().catch(() => ({ ok: false, message: "The change did not reach the server. Try again." }));
    setMessage(r);
    if (r.ok) after();
  }), [save, done]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); if (dirty && !busy) submit(); } };
    const leave = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener("keydown", key); window.addEventListener("beforeunload", leave);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("beforeunload", leave); };
  }, [dirty, busy, submit]);
  return { message, busy, submit };
}
