"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Fabric = { id: string; short: string; name: string; gsm: string; use: string; rough: number; sheen: number };

const SCALE_MIN = 80, SCALE_MAX = 400;
const LOUPE = 150;

function range(gsm: string) {
  const n = gsm.match(/\d+/g)?.map(Number) ?? [SCALE_MIN, SCALE_MIN];
  return { lo: n[0], hi: n[1] ?? n[0] };
}

/** pinking-shears outline around the whole swatch */
function pinkedPath(steps = 34, depth = 7) {
  const pts: string[] = [];
  const p = (i: number) => `${(i / steps) * 100}%`;
  for (let i = 0; i <= steps; i++) pts.push(`${p(i)} ${i % 2 ? 0 : depth}px`);
  for (let i = 1; i <= steps; i++) pts.push(`calc(100% - ${i % 2 ? 0 : depth}px) ${p(i)}`);
  for (let i = steps - 1; i >= 0; i--) pts.push(`${p(i)} calc(100% - ${i % 2 ? 0 : depth}px)`);
  for (let i = steps - 1; i >= 1; i--) pts.push(`${i % 2 ? 0 : depth}px ${p(i)}`);
  return `polygon(${pts.join(",")})`;
}

type Deco = { id: string; label: string; note: string };
const LIGHT = new Set(["jersey", "pique", "terry"]);

function DecoLayer({ kind }: { kind: string | null }) {
  if (!kind || kind === "wash") return null;
  if (kind === "labels")
    return (
      <div className="deco-frame" aria-hidden="true">
        <div className="deco deco-labels" key="labels"><span className="dl-mark" /><b>MUSAB</b><i>CLOTHING</i></div>
      </div>
    );
  return (
    <div className="deco-frame" aria-hidden="true">
      <div className={`deco deco-${kind}`} key={kind}><span className="deco-ink" /></div>
    </div>
  );
}

export default function SwatchFan({ fabrics, decorations }: { fabrics: Fabric[]; decorations: Deco[] }) {
  const [deco, setDeco] = useState<string | null>(null);
  const [sel, setSel] = useState(0);
  const [live, setLive] = useState(false);
  const f = fabrics[sel];
  const r = range(f.gsm);
  const clip = useMemo(() => pinkedPath(), []);
  const clothRef = useRef<HTMLDivElement>(null);
  const radios = useRef<(HTMLButtonElement | null)[]>([]);

  const place = useCallback((x: number, y: number) => {
    const el = clothRef.current;
    if (!el) return;
    el.style.setProperty("--lx", `${x}px`);
    el.style.setProperty("--ly", `${y}px`);
  }, []);

  // resting position of the loupe until the pointer arrives
  useEffect(() => {
    const el = clothRef.current;
    if (!el) return;
    const rest = () => {
      el.style.setProperty("--cw", `${el.clientWidth}px`);
      el.style.setProperty("--ch", `${el.clientHeight}px`);
      if (!live) place(el.clientWidth * 0.72, el.clientHeight * 0.5);
    };
    rest();
    const ro = new ResizeObserver(rest);
    ro.observe(el);
    return () => ro.disconnect();
  }, [live, place]);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const x = Math.min(Math.max(e.clientX - b.left, 0), b.width);
    const y = Math.min(Math.max(e.clientY - b.top, 0), b.height);
    place(x, y);
  };

  const choose = (i: number, focus = false) => {
    setSel(i);
    if (focus) radios.current[i]?.focus();
  };
  const onKey = (e: React.KeyboardEvent) => {
    const n = fabrics.length;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { choose((sel + 1) % n, true); e.preventDefault(); }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") { choose((sel + n - 1) % n, true); e.preventDefault(); }
  };

  const tex = `url(/fabrics/${f.id}.webp)`;

  return (
    <div className="studio">
      <div className="bench">
        <div
          ref={clothRef}
          className={`cloth ${live ? "is-live" : ""} ${deco === "wash" ? "is-wash" : ""}`}
          style={{ clipPath: clip, "--tex": tex, "--sheen": f.sheen, "--ink": LIGHT.has(f.id) ? "#0a1b36" : "#f3ede0" } as React.CSSProperties}
          onPointerEnter={() => setLive(true)}
          onPointerLeave={() => setLive(false)}
          onPointerMove={onMove}
          onPointerDown={onMove}
          role="img"
          aria-label={`${f.name} swatch. Move the pointer over it to magnify the weave.`}
        >
          <div className="cloth-tex" key={f.id} />
          <div className="cloth-light" aria-hidden="true" />
          <span className="cloth-stitch" aria-hidden="true" />
          <DecoLayer kind={deco} />
          <div className="loupe" aria-hidden="true" style={{ width: LOUPE, height: LOUPE, "--lp": `${LOUPE / 2}px` } as React.CSSProperties}>
            <span className="loupe-img" key={f.id} />
            <DecoLayer kind={deco} />
            <span className="loupe-gloss" />
          </div>
        </div>

        <div className="hang-tag" aria-hidden="true">
          <i />
          <span key={f.id}><b>{f.short}</b>{f.gsm.replace(" to ", "–").replace(" gsm", "")} gsm</span>
        </div>
        <div className="bench-nav">
          <button type="button" className="nav-btn" onClick={() => choose((sel + fabrics.length - 1) % fabrics.length)} aria-label="Previous fabric">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
          </button>
          <p className="bench-hint" aria-hidden="true"><b>{sel + 1} / {fabrics.length}</b><span className="hint-fine">Move over the cloth to magnify the weave</span><span className="hint-touch">Drag across the cloth to magnify the weave</span></p>
          <button type="button" className="nav-btn" onClick={() => choose((sel + 1) % fabrics.length)} aria-label="Next fabric">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
        </div>

      </div>

      <div className="fab-panel">
        <div className="chips" role="radiogroup" aria-label="Choose a fabric" onKeyDown={onKey}>
          {fabrics.map((fb, i) => (
            <button
              key={fb.id}
              ref={(el) => { radios.current[i] = el; }}
              type="button"
              role="radio"
              aria-checked={i === sel}
              tabIndex={i === sel ? 0 : -1}
              className={`chip ${i === sel ? "is-sel" : ""}`}
              onClick={() => choose(i)}
            >
              <span className="chip-img" style={{ backgroundImage: `url(/fabrics/t-${fb.id}.webp)` }} />
              <span className="chip-name">{fb.short}</span>
            </button>
          ))}
        </div>
        <div className="fab-inner" key={f.id} aria-live="polite">
          <h3>{f.name}</h3>
          <p className="fab-use">Best for <strong>{f.use.toLowerCase()}</strong></p>

          <div className="meter">
            <div className="meter-top"><span>Weight</span><b>{f.gsm}</b></div>
            <div className="gauge" aria-hidden="true">
              <span className="gauge-fill" style={{ left: `${((r.lo - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100}%`, width: `${Math.max(4, ((r.hi - r.lo) / (SCALE_MAX - SCALE_MIN)) * 100)}%` }} />
            </div>
            <div className="gauge-scale" aria-hidden="true"><span>Light</span><span>Heavy</span></div>
          </div>

          <div className="duo">
            <div className="meter">
              <div className="meter-top"><span>Hand feel</span></div>
              <b className="meter-val">{f.rough > 0.8 ? "Soft and dense" : f.rough > 0.6 ? "Smooth and sturdy" : "Light and slick"}</b>
              <div className="pips" aria-hidden="true">{Array.from({ length: 5 }, (_, k) => <i key={k} className={k < Math.round(f.rough * 5) ? "on" : ""} style={{ animationDelay: `${k * 50}ms` }} />)}</div>
            </div>
            <div className="meter">
              <div className="meter-top"><span>Sheen</span></div>
              <b className="meter-val">{f.sheen > 0.4 ? "Sporty shine" : f.sheen > 0.15 ? "Soft lustre" : "Matte"}</b>
              <div className="pips" aria-hidden="true">{Array.from({ length: 5 }, (_, k) => <i key={k} className={k < Math.max(1, Math.round(f.sheen * 5)) ? "on" : ""} style={{ animationDelay: `${k * 50}ms` }} />)}</div>
            </div>
          </div>

          <a className="fab-link" href="#quote">Request this fabric
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </a>
        </div>
      </div>

      <div className="stitches">
        <p id="fin-h">Preview a finish on the swatch</p>
        <ul role="group" aria-labelledby="fin-h">
          {decorations.map((d, i) => (
            <li key={d.id} style={{ "--i": i } as React.CSSProperties}>
              <button type="button" className={`fin ${deco === d.id ? "is-on" : ""}`} aria-pressed={deco === d.id} onClick={() => setDeco(deco === d.id ? null : d.id)}>{d.label}</button>
            </li>
          ))}
        </ul>
        <p className="fin-note" aria-live="polite">{decorations.find((d) => d.id === deco)?.note ?? "Choose a finish to see it applied. Choose it again to remove it."}</p>
      </div>
    </div>
  );
}
