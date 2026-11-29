"use client";
import { useState } from "react";
export default function Copy({ text, name = "Copy post text" }: { text: string; name?: string }) {
  const [label, setLabel] = useState(name);
  return <button type="button" className="a-btn ghost" onClick={async () => { try { await navigator.clipboard.writeText(text); setLabel("Copied"); } catch { setLabel("Copy failed, select the text instead"); } }}>{label}</button>;
}
