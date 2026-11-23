"use client";
import { useState } from "react";

import TeeStage, { type Garment } from "./TeeStage";

type Line = { id: string; title: string; items: string; note: string };
type Facts = { minOrder: number; sampleDays: number; leadWeeks: string };

const PALETTE = [
  { name: "Navy", hex: "#16294d" }, { name: "Sky", hex: "#6f93bd" }, { name: "Teal", hex: "#1c6b63" }, { name: "Cream", hex: "#ece6d6" },
  { name: "Black", hex: "#1b1c1f" }, { name: "Olive", hex: "#56704a" }, { name: "Brick", hex: "#b13a23" }, { name: "Royal", hex: "#1f5fc4" }, { name: "White", hex: "#fbfaf6" }, { name: "Gold", hex: "#e0b020" },
];
const DEFAULTS = [4, 1, 7, 3];
const OPTIONS: [Garment, string][][] = [
  [["tee", "T-shirt"], ["hoodie", "Hoodie"], ["denim", "Denim"], ["jacket", "Jacket"]],
  [["blazer", "Blazer"], ["scrubs", "Medical"], ["industrial", "Industrial"]],
  [["jersey", "Jersey"], ["team", "Team wear"], ["active", "Activewear"], ["track", "Track jacket"], ["trackpants", "Trousers"], ["shorts", "Shorts"]],
  [["tee", "T-shirt"]],
];
const RAW_NOTE: Partial<Record<Garment, string>> = { denim: "Washed indigo denim, shown without prints.", jacket: "Black leather, shown without prints.", blazer: "Navy tailoring, shown with a small chest logo and a clean back.", scrubs: "Teal scrubs, shown with a small logo above the pocket and a clean back.", industrial: "Navy work jacket with reflective tape, shown with a small logo on the chest pocket and a clean back." };
const CHIP_GARMENT: Record<string, Garment> = { "t-shirts": "tee", hoodies: "hoodie", denim: "denim", jackets: "jacket", corporate: "blazer" };
const VIEWS = [{ n: "Front" }, { n: "Side" }, { n: "Back" }];


export default function ProductShowcase({ lines, facts }: { lines: Line[]; facts: Facts }) {
  const [sel, setSel] = useState(0);
  const [pick, setPick] = useState<number[]>(DEFAULTS);
  const [view, setView] = useState(0);
  const [garms, setGarms] = useState<Garment[]>(["tee", "blazer", "jersey", "tee"]);
  const garm = garms[sel];
  const [trims, setTrims] = useState<number[]>([0, 0, 0, 0]);
  const n = lines.length;

  const go = (i: number) => setSel((i + n) % n);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { go(sel + 1); e.preventDefault(); }
    if (e.key === "ArrowUp") { go(sel - 1); e.preventDefault(); }
  };

  return (
    <div className="pshow">
      <div className="pstage rv-i" style={{ "--d": ".45s" } as React.CSSProperties}>
        <div className="pstage-glow" aria-hidden="true" />
        <div className="pfloor" aria-hidden="true"><i /><i /></div>
        {OPTIONS[sel].length > 1 && (
          <div className="pgarm" role="radiogroup" aria-label="Garment">
            {OPTIONS[sel].map(([id, n]) => (
              <button key={id} type="button" role="radio" aria-checked={garm === id} className={garm === id ? "on" : ""} onClick={() => setGarms((g) => g.map((v, m) => (m === sel ? id : v)))}>{n}</button>
            ))}
          </div>
        )}
        <TeeStage kind={sel} color={PALETTE[pick[sel]].hex} trim={PALETTE[trims[sel]].hex} view={view} onView={setView} garment={garm} />
        <div className="pviews" role="radiogroup" aria-label="Garment view">
          {VIEWS.map((v, i) => (
            <button key={v.n} type="button" role="radio" aria-checked={view === i} className={view === i ? "on" : ""} onClick={() => setView(i)}>{v.n}</button>
          ))}
        </div>
        <p className="phint" aria-hidden="true">Drag to turn it</p>
      </div>

      <div className="pside rv-i" style={{ "--d": ".6s" } as React.CSSProperties}>
        <div className="plist" role="tablist" aria-orientation="vertical" aria-label="Product lines" onKeyDown={onKey}>
          {lines.map((l, i) => (
            <div className={`prow ${sel === i ? "on" : ""}`} key={l.id}>
              <button type="button" role="tab" id={`tab-${l.id}`} aria-selected={sel === i} aria-controls={`panel-${l.id}`} tabIndex={sel === i ? 0 : -1} onClick={() => setSel(i)}>
                <span className="prow-n">0{i + 1}</span>
                <span className="prow-t">{l.title}</span>
                <span className="prow-i" aria-hidden="true" />
              </button>
              <div className="prow-body" id={`panel-${l.id}`} role="tabpanel" aria-labelledby={`tab-${l.id}`}>
                <div className="prow-inner">
                  <ul className="prow-items" aria-label="Garments">{l.items.split(",").map((t) => {
                    const name = t.trim();
                    const g = CHIP_GARMENT[name.toLowerCase()];
                    const live = !!g && OPTIONS[i].some(([id]) => id === g);
                    return (
                      <li key={name}>
                        {live ? (
                          <button type="button" aria-pressed={garms[i] === g} className={garms[i] === g ? "on" : ""} title={`Show the ${name.toLowerCase()} on the stage`}
                            onClick={() => { setSel(i); setView(0); setGarms((a) => a.map((v, m) => (m === i ? g : v))); }}>{name}</button>
                        ) : (
                          <a href="#quote" title={`Ask us about ${name.toLowerCase()}`}>{name}</a>
                        )}
                      </li>
                    );
                  })}</ul>
                  <p className="prow-note">{l.note}</p>
                  {RAW_NOTE[garms[i]] ? <p className="pdenim">{RAW_NOTE[garms[i]]}</p> : (
                  <>
                  <p className="ptrim-l">Colour</p>
                  <div className="pcolors" role="radiogroup" aria-label="Garment colour">
                    {PALETTE.map((c, k) => (
                      <button key={c.name} type="button" role="radio" aria-checked={pick[i] === k} aria-label={c.name} title={c.name}
                        className={pick[i] === k ? "on" : ""} style={{ background: c.hex }}
                        onClick={() => setPick((p) => p.map((v, m) => (m === i ? k : v)))} />
                    ))}
                    <em>{PALETTE[pick[i]].name}</em>
                  </div>
                  {(garms[i] === "team" || garms[i] === "track" || garms[i] === "trackpants" || garms[i] === "shorts") && (
                    <>
                      <p className="ptrim-l">Trim and number</p>
                      <div className="pcolors" role="radiogroup" aria-label="Trim colour">
                        {PALETTE.map((c, k) => (
                          <button key={c.name} type="button" role="radio" aria-checked={trims[i] === k} aria-label={`Trim ${c.name}`} title={`Trim ${c.name}`} className={trims[i] === k ? "on" : ""} style={{ background: c.hex }} onClick={() => setTrims((t) => t.map((v, m) => (m === i ? k : v)))} />
                        ))}
                        <em>{PALETTE[trims[i]].name}</em>
                      </div>
                    </>
                  )}
                  </>
                )}
                  <a className="pquote" href="#quote">Get a quote<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></a>
                </div>
              </div>
            </div>
          ))}
        </div>

        <dl className="pfacts">
          <div><dt>{facts.minOrder}</dt><dd>pieces min per style</dd></div>
          <div><dt>{facts.sampleDays} days</dt><dd>to first sample</dd></div>
          <div><dt>{facts.leadWeeks} wks</dt><dd>bulk production</dd></div>
        </dl>
      </div>
    </div>
  );
}
