"use client";
import { useRef, useState } from "react";
import GarmentImage, { type Garment, type View } from "@/components/GarmentImage";
import { PALETTE } from "@/content/products";

const VIEWS: View[] = ["front", "side", "back"];
const nameOf = (hex: string) => PALETTE.find((c) => c.hex === hex)?.name ?? hex.toUpperCase();

function Swatches({ list, value, onPick, label }: { list: string[]; value: string; onPick: (c: string) => void; label: string }) {
  return (
    <div className="cs-sw">
      <p>{label}: <b>{nameOf(value)}</b></p>
      <div role="radiogroup" aria-label={label}>
        {list.map((c) => <button key={c} type="button" role="radio" aria-checked={value === c} aria-label={nameOf(c)} title={nameOf(c)} style={{ background: c }} onClick={() => onPick(c)} />)}
      </div>
    </div>
  );
}

/** One garment to turn and colour: drag it sideways or use the buttons. */
export default function ProductStage({ garment: p }: { garment: Garment }) {
  const [view, setView] = useState(0);
  const [color, setColor] = useState(p.colors?.[0]);
  const [trim, setTrim] = useState(p.trimColors?.[0]);
  const from = useRef<number | null>(null);
  const turns = !p.photo && !p.drawn;

  const move = (e: React.PointerEvent) => {
    if (from.current === null) return;
    const moved = e.clientX - from.current;
    if (Math.abs(moved) < 56) return;
    from.current = e.clientX;
    setView((v) => (v + (moved < 0 ? 1 : VIEWS.length - 1)) % VIEWS.length);
  };
  const stop = () => { from.current = null; };

  return (
    <div className="cs-show">
      <div className={`cs-stage ${turns ? "turns" : ""}`} role="img" aria-label={`${p.name}, ${turns ? `${VIEWS[view]} view` : "photo"}`}
        onPointerDown={(e) => { if (turns) from.current = e.clientX; }} onPointerMove={move} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}>
        <span className="cs-floor" />
        {(turns ? VIEWS : VIEWS.slice(0, 1)).map((v, i) => (
          <span key={v} className={`cs-view ${i === view ? "on" : ""}`}><GarmentImage p={p} view={v} color={color} trim={trim} /></span>
        ))}
      </div>
      {turns && (
        <div className="cs-views" role="radiogroup" aria-label="View">
          {VIEWS.map((v, i) => <button key={v} type="button" role="radio" aria-checked={view === i} onClick={() => setView(i)}>{v[0].toUpperCase() + v.slice(1)}</button>)}
        </div>
      )}
      {p.colors && !p.photo && (
        <div className="cs-colours">
          <Swatches list={p.colors} value={color!} onPick={setColor} label="Colour" />
          {p.trimColors && <Swatches list={p.trimColors} value={trim!} onPick={setTrim} label="Trim" />}
          <small>Screen previews. We dye to your reference.</small>
        </div>
      )}
      {p.fixed && !p.photo && <p className="cs-fixed">{p.fixed} Other colours on request.</p>}
    </div>
  );
}
