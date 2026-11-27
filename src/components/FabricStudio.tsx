"use client";
import { to } from "@/config/businesses";
import { useRef, useState } from "react";
import { fabricDetails, type Level } from "@/content/fabrics";
import { decorations } from "@/config/site";

type Fabric = { id: string; short: string; name: string; gsm: string; use: string };
const MIN = 80, MAX = 400;
const METERS: [keyof typeof fabricDetails["jersey"], string][] = [["breath", "Breathability"], ["warmth", "Warmth"], ["stretch", "Stretch"], ["structure", "Structure"]];
const DECO = decorations.filter((d) => d.id !== "labels");
const LEVEL: Record<Level, string> = { best: "Best", good: "Good", no: "Not suited" };

function span(gsm: string) { const n = gsm.match(/\d+/g)?.map(Number) ?? [MIN]; return [n[0], n[1] ?? n[0]]; }
function pinked(steps = 30, d = 7) {
  const p = (i: number) => `${(i / steps) * 100}%`, o: string[] = [];
  for (let i = 0; i <= steps; i++) o.push(`${p(i)} ${i % 2 ? 0 : d}px`);
  for (let i = 1; i <= steps; i++) o.push(`calc(100% - ${i % 2 ? 0 : d}px) ${p(i)}`);
  for (let i = steps - 1; i >= 0; i--) o.push(`${p(i)} calc(100% - ${i % 2 ? 0 : d}px)`);
  for (let i = steps - 1; i >= 1; i--) o.push(`${i % 2 ? 0 : d}px ${p(i)}`);
  return `polygon(${o.join(",")})`;
}
const CLIP = pinked();

function Meter({ v, label }: { v: number; label: string }) {
  return (
    <div className="fb-meter" role="img" aria-label={`${label}: ${v} out of 5`}>
      <span>{label}</span>
      <i>{[1, 2, 3, 4, 5].map((n) => <b key={n} className={n <= v ? "on" : ""} style={{ "--n": n } as React.CSSProperties} />)}</i>
    </div>
  );
}

function WeightScale({ gsm, compare }: { gsm: string; compare?: string }) {
  const [lo, hi] = span(gsm);
  const pos = (n: number) => `${((n - MIN) / (MAX - MIN)) * 100}%`;
  const c = compare ? span(compare) : null;
  return (
    <div className="fb-scale" role="img" aria-label={`Weight ${gsm}`}>
      <div className="fb-track">
        {c && <em style={{ left: pos(c[0]), width: `calc(${pos(c[1])} - ${pos(c[0])})` }} />}
        <u style={{ left: pos(lo), width: `max(10px, calc(${pos(hi)} - ${pos(lo)}))` }} />
      </div>
      <div className="fb-ticks"><span>Light</span><span>240</span><span>Heavy</span></div>
    </div>
  );
}

export default function FabricStudio({ fabrics }: { fabrics: Fabric[] }) {
  const [sel, setSel] = useState(0);
  const [cmp, setCmp] = useState<number | null>(null);
  const clothRef = useRef<HTMLDivElement>(null);
  const f = fabrics[sel];
  const d = fabricDetails[f.id];
  const o = cmp !== null ? fabrics[cmp] : null;
  const od = o ? fabricDetails[o.id] : null;

  const move = (e: React.PointerEvent) => {
    const el = clothRef.current; if (!el) return;
    const b = el.getBoundingClientRect();
    const x = Math.min(Math.max(e.clientX - b.left, 0), b.width), y = Math.min(Math.max(e.clientY - b.top, 0), b.height);
    el.style.setProperty("--lx", `${x}px`); el.style.setProperty("--ly", `${y}px`);
    el.style.setProperty("--px", `${(x / b.width) * 100}%`); el.style.setProperty("--py", `${(y / b.height) * 100}%`);
  };
  const key = (e: React.KeyboardEvent) => {
    const n = fabrics.length;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { setSel((sel + 1) % n); e.preventDefault(); }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") { setSel((sel + n - 1) % n); e.preventDefault(); }
  };

  return (
    <div className="fb-studio">
      <div className="fb-picker" role="tablist" aria-label="Choose a fabric" onKeyDown={key}>
        {fabrics.map((x, i) => (
          <button key={x.id} type="button" role="tab" aria-selected={sel === i} tabIndex={sel === i ? 0 : -1} className={sel === i ? "on" : ""} onClick={() => { setSel(i); if (cmp === i) setCmp(null); }}>
            <span className="fb-chip" style={{ backgroundImage: `url(/fabrics/t-${x.id}.webp)` }} aria-hidden="true" />
            {x.short}
          </button>
        ))}
      </div>

      <div className="fb-grid">
        <div className="fb-view">
          <div className="fb-cloth-wrap">
            <div className="fb-cloth" ref={clothRef} onPointerMove={move} style={{ "--img": `url(/fabrics/${f.id}.webp)`, clipPath: CLIP } as React.CSSProperties}>
              <div className="fb-cloth-img" key={f.id} />
              <span className="fb-loupe" aria-hidden="true" />
            </div>
          </div>
          <p className="fb-hint" aria-hidden="true">Move over or tap the swatch to magnify the weave</p>
        </div>

        <div className="fb-info" key={f.id}>
          <p className="eyebrow">{String(sel + 1).padStart(2, "0")} / {String(fabrics.length).padStart(2, "0")}</p>
          <h3>{f.name}</h3>
          <p className="fb-feel">{d.feel}</p>
          <p className="fb-made">{d.made}</p>

          <p className="fb-l">Weight <b>{f.gsm}</b></p>
          <WeightScale gsm={f.gsm} compare={o?.gsm} />

          <div className="fb-meters">
            {METERS.map(([k, l]) => <Meter key={k} v={d[k] as number} label={l} />)}
          </div>

          <p className="fb-l">Best for</p>
          <ul className="fb-tags">{d.best.map((b) => <li key={b}>{b}</li>)}</ul>

          <p className="fb-l">Decoration</p>
          <ul className="fb-deco">
            {DECO.map((x) => (
              <li key={x.id} className={`lv-${d.deco[x.id as keyof typeof d.deco]}`}><span>{x.label}</span><b>{LEVEL[d.deco[x.id as keyof typeof d.deco]]}</b></li>
            ))}
          </ul>
          <p className="fb-care">{d.care}</p>
          <a className="pquote" href={to("clothing", "/products")}>See it on garments
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </a>
        </div>
      </div>

      <div className="fb-compare dark">
        <div className="fb-compare-head">
          <h3>Compare with another fabric</h3>
          <div className="fb-compare-pick" role="group" aria-label="Fabric to compare">
            {fabrics.map((x, i) => i !== sel && (
              <button key={x.id} type="button" aria-pressed={cmp === i} className={cmp === i ? "on" : ""} onClick={() => setCmp(cmp === i ? null : i)}>{x.short}</button>
            ))}
          </div>
        </div>
        {o && od ? (
          <div className="fb-cmp-grid">
            <div className="fb-cmp-name"><span /></div>
            <div className="fb-cmp-name a">{f.name}</div>
            <div className="fb-cmp-name b">{o.name}</div>
            {METERS.map(([k, l]) => (
              <div className="fb-cmp-row" key={k}>
                <span>{l}</span>
                <div className="fb-bar a"><i style={{ width: `${(d[k] as number) * 20}%` }} /></div>
                <div className="fb-bar b"><i style={{ width: `${(od[k] as number) * 20}%` }} /></div>
              </div>
            ))}
            <div className="fb-cmp-row"><span>Weight</span><div className="fb-cmp-txt a">{f.gsm}</div><div className="fb-cmp-txt b">{o.gsm}</div></div>
            <div className="fb-cmp-row"><span>Best for</span><div className="fb-cmp-txt a">{d.best.join(", ")}</div><div className="fb-cmp-txt b">{od.best.join(", ")}</div></div>
          </div>
        ) : <p className="fb-cmp-empty">Pick a second fabric to see weight, breathability, warmth, stretch and structure side by side.</p>}
      </div>
    </div>
  );
}
