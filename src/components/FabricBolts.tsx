"use client";
import { useState } from "react";

type F = { id: string; short: string; name: string; gsm: string; use: string };

/** Hero: fabric bolts standing side by side. The active one opens to show the cloth. */
export default function FabricBolts({ fabrics }: { fabrics: F[] }) {
  const [on, setOn] = useState(0);
  return (
    <ul className="fb-bolts" aria-label="Our fabrics">
      {fabrics.map((f, i) => (
        <li key={f.id} className={on === i ? "on" : ""} style={{ "--i": i } as React.CSSProperties}>
          <a href="#studio" onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onClick={() => setOn(i)} aria-label={`${f.name}, ${f.gsm}`}>
            <span className="fb-bolt-img" style={{ backgroundImage: `url(/fabrics/${f.id}.webp)` }} />
            <span className="fb-bolt-label"><b>{f.short}</b><i>{f.gsm}</i></span>
            <span className="fb-bolt-n">{String(i + 1).padStart(2, "0")}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
