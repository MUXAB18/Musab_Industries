"use client";
import { useState } from "react";
import Link from "next/link";
import In from "./In";
import { Arrow } from "./parts";

type Item = { id: string; group: string; node: React.ReactNode };

/** The product grid. With tabs it filters by line, and the closing tile fills whatever is left of the last row. */
export default function Shelf({ p: x, items, tabs = [], ask, first }: { p: string; first?: number; items: Item[]; tabs?: { id: string; label: string }[]; ask: { href: string; title: string; text: string } }) {
  const [tab, setTab] = useState("");
  const [moved, setMoved] = useState(false);
  // `first` shortens the unfiltered list; each tab still shows its whole line.
  const shown = tab ? items.filter((p) => p.group === tab) : items.slice(0, first);
  // Columns are 4, 3, 2 and 1 as the screen narrows.
  const left = (cols: number) => cols - (shown.length % cols);
  return (
    <>
      {tabs.length > 1 && (
        <div className={`${x}-filter`} role="group" aria-label="Show a product line">
          {[{ id: "", label: "All" }, ...tabs].map((t) => <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => { setTab(t.id); setMoved(true); }}>{t.label}</button>)}
        </div>
      )}
      <ul className={`${x}-shelf ${moved ? "is-moved" : ""}`} key={tab}>
        {shown.map((p, i) => <In as="li" key={p.id} style={{ "--i": i % 4, "--n": i } as React.CSSProperties}>{p.node}</In>)}
        <In as="li" className={`${x}-ask`} style={{ "--i": shown.length % 4, "--n": shown.length, "--s4": left(4), "--s3": left(3), "--s2": left(2) } as React.CSSProperties}>
          <Link href={ask.href}><b>{ask.title}</b><span>{ask.text}</span><i aria-hidden="true"><Arrow /></i></Link>
        </In>
      </ul>
    </>
  );
}
