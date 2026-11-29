"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import Link from "next/link";
import { INSTRUMENTS } from "../surgical-options";
import In from "../kit/In";
import Lens from "./Lens";
import { Arrow } from "../kit/parts";

export type Finish = { name: string; on: { name: string; href: string }[] };

// How each finish is shown and what it means. A finish added in the admin panel under another name is shown plain.
// `show` is the instrument it opens on.
const KINDS: { re: RegExp; kind: string; show: string; note: string }[] = [
  { re: /satin|matt/i, kind: "satin", show: "scissors", note: "A soft, even surface that keeps glare down." },
  { re: /mirror|polish/i, kind: "mirror", show: "forceps", note: "A bright, polished surface that reflects like a mirror." },
  { re: /laser|mark|etch/i, kind: "laser", show: "scissors", note: "Your name or reference marked onto the instrument by laser. The glass shows where our mark sits." },
  { re: /gold/i, kind: "gold", show: "holder", note: "Ring handles in a gold colour, as on the needle holder shown here." },
  { re: /colou?r|coat/i, kind: "colour", show: "tweezers", note: "A coloured coating over the instrument. Tell us the colour you need." },
];
const kindOf = (name: string) => KINDS.find((k) => k.re.test(name)) ?? { kind: "plain", show: "scissors", note: "Tell us how you want this finish and we confirm it on the sample." };

// Where the mark, and a point worth a close look, sit in each picture (fractions of its width and height).
const SPOTS: Record<string, { mark: [number, number]; look: [number, number] }> = {
  scissors: { mark: [0.58, 0.45], look: [0.39, 0.58] },
  forceps: { mark: [0.73, 0.23], look: [0.28, 0.57] },
  tweezers: { mark: [0.83, 0.2], look: [0.53, 0.44] },
  holder: { mark: [0.18, 0.84], look: [0.75, 0.44] },
};
const GOLD_SPOT: [number, number] = [0.83, 0.58];
const COATS = [["Blue", "#1668b0"], ["Black", "#20242b"], ["Rose", "#c24a68"], ["Green", "#1f8a67"]];

/** The inspection bench: choose a finish, see it on an instrument, and look closer through the glass. */
export default function Bench({ finishes, quoteHref }: { finishes: Finish[]; quoteHref: string }) {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [coat, setCoat] = useState(0);
  // The glass sweeps across on arrival only; after a choice it goes straight to the detail.
  const [chosen, setChosen] = useState(false);
  const finish = finishes[Math.min(at, finishes.length - 1)];
  const k = kindOf(finish.name);
  // The gold handles are part of one picture, so that finish is always shown on it.
  const id = k.kind === "gold" ? "holder" : picked ?? k.show;
  const item = INSTRUMENTS.find((x) => x.id === id) ?? INSTRUMENTS[0];
  const spot = k.kind === "gold" ? GOLD_SPOT : SPOTS[item.id][k.kind === "laser" ? "mark" : "look"];

  const choose = (i: number) => { setAt(i); setPicked(null); setChosen(true); };
  const keys = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (at + step + finishes.length) % finishes.length;
    choose(next);
    e.currentTarget.querySelectorAll("button")[next]?.focus();
  };

  return (
    <In className="ss-bench">
      <div className={`ss-bench-view ${chosen ? "is-chosen" : ""}`}>
        <div className={`ss-plate ss-fx-${k.kind}`} style={{ "--coat": COATS[coat][1] } as React.CSSProperties}>
          <div className="ss-object" key={`${item.id}-${k.kind}`}>
            <Lens src={item.image.src} width={item.image.width} height={item.image.height} spot={spot} alt={`Illustration of ${finish.name.toLowerCase()}, shown on ${item.label.toLowerCase()}`} />
          </div>
          {k.kind === "colour" && (
            <div className="ss-coats" role="radiogroup" aria-label="Coating colour">
              {COATS.map(([name, hex], i) => <button key={name} type="button" role="radio" aria-checked={coat === i} aria-label={name} title={name} style={{ background: hex }} onClick={() => setCoat(i)} />)}
            </div>
          )}
        </div>
        <div className="ss-bench-foot">
          <div className="ss-picks" role="radiogroup" aria-label="Instrument shown">
            {INSTRUMENTS.map((s) => (
              <button key={s.id} type="button" role="radio" aria-checked={item.id === s.id} disabled={k.kind === "gold" && s.id !== "holder"} onClick={() => { setPicked(s.id); setChosen(true); }} aria-label={s.label} title={s.label}>
                <img src={s.image.src} alt="" />
              </button>
            ))}
          </div>
          <p>Screen illustration. Your sample is made to your specification.</p>
        </div>
      </div>

      <div className="ss-bench-side">
        <div className="ss-finlist" role="radiogroup" aria-label="Choose a finish" onKeyDown={keys}>
          {finishes.map((f, i) => (
            <button key={f.name} type="button" role="radio" aria-checked={at === i} tabIndex={at === i ? 0 : -1} style={{ "--i": i } as React.CSSProperties} onClick={() => choose(i)}>{f.name}</button>
          ))}
        </div>
        <div className="ss-finpanel" key={finish.name} aria-live="polite">
          <h3>{finish.name}</h3>
          <p>{k.note}</p>
          {finish.on.length > 0 && <p className="ss-finon">Offered on {finish.on.map((p, i) => <span key={p.href}>{i > 0 && ", "}<Link href={p.href}>{p.name}</Link></span>)}</p>}
          <a className="ss-pill solid" href={quoteHref}>Ask for this finish <Arrow /></a>
        </div>
      </div>
    </In>
  );
}
