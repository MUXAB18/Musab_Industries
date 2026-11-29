"use client";
import { useRouter } from "next/navigation";
import type { PageHit } from "./Palette";

export default function PagePicker({ pages, path, base }: { pages: PageHit[]; path: string; base: string }) {
  const router = useRouter();
  const sections = [...new Set(pages.map((p) => p.section))];
  return (
    <label className="a-grow">Page<select value={path} onChange={(e) => router.push(`${base}?path=${encodeURIComponent(e.target.value)}`)}>
      {sections.map((s) => <optgroup key={s} label={s}>{pages.filter((p) => p.section === s).map((p) => <option key={p.path} value={p.path}>{p.label} ({p.path})</option>)}</optgroup>)}
    </select></label>
  );
}
