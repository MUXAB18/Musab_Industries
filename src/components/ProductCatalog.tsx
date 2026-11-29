"use client";
import { to } from "@/config/businesses";
import { useEffect, useRef, useState } from "react";
import { categories, PALETTE, type Category } from "@/content/products";
import GarmentImage, { type Garment, type View } from "./GarmentImage";

const VIEWS: View[] = ["front", "side", "back"];
const nameOf = (hex: string) => PALETTE.find((c) => c.hex === hex)?.name ?? hex.toUpperCase();
const cat = (id: Category) => categories.find((c) => c.id === id)!.label;

function Arrow() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
}

function Swatches({ list, value, onPick, label }: { list: string[]; value: string; onPick: (c: string) => void; label: string }) {
  const custom = !list.includes(value);
  return (
    <div className="pd-sw" role="radiogroup" aria-label={label}>
      {list.map((c) => <button key={c} type="button" role="radio" aria-checked={value === c} aria-label={nameOf(c)} title={nameOf(c)} className={value === c ? "on" : ""} style={{ background: c }} onClick={() => onPick(c)} />)}
      <label className={`pd-custom ${custom ? "on" : ""}`} title="Pick any colour" style={custom ? { background: value } : undefined}>
        <input type="color" value={value} aria-label={`Custom ${label.toLowerCase()}`} onChange={(e) => onPick(e.target.value)} />
        {!custom && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>}
      </label>
    </div>
  );
}

function Card({ p, i, onOpen }: { p: Garment; i: number; onOpen: () => void }) {
  return (
    <li className="pc-card" style={{ "--i": i } as React.CSSProperties}>
      <button type="button" className="pc-open" onClick={onOpen} aria-label={`View ${p.name} details`}>
        <span className="pc-media">
          <span className="pc-view pc-v-front"><GarmentImage p={p} view="front" /></span>
          <span className="pc-view pc-v-back"><GarmentImage p={p} view="back" /></span>
          <span className="pc-num">{String(i + 1).padStart(2, "0")}</span>
          <span className="pc-more">View details <Arrow /></span>
        </span>
        <span className="pc-body">
          <span className="pc-cat">{cat(p.category)}</span>
          <span className="pc-name">{p.name}</span>
          <span className="pc-tag">{p.tagline}</span>
          <span className="pc-meta"><b>{p.fabric}</b><i>{p.weight}</i></span>
        </span>
      </button>
    </li>
  );
}

function Detail({ index, list, onClose, onNav }: { index: number; list: Garment[]; onClose: () => void; onNav: (d: number) => void }) {
  const p = list[index];
  const [view, setView] = useState<View>("front");
  const [color, setColor] = useState(p.colors?.[0]);
  const [trim, setTrim] = useState(p.trimColors?.[0]);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { setView("front"); setColor(p.colors?.[0]); setTrim(p.trimColors?.[0]); }, [p]);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onNav(1);
      if (e.key === "ArrowLeft") onNav(-1);
    };
    window.addEventListener("keydown", k);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", k); };
  }, [onClose, onNav]);
  return (
    <div className="pd-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pd dark" role="dialog" aria-modal="true" aria-label={p.name}>
        <button ref={closeRef} type="button" className="pd-x" onClick={onClose} aria-label="Close">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" /></svg>
        </button>
        <div className="pd-stage">
          <div className="pd-glow" aria-hidden="true" />
          {VIEWS.map((v) => (
            <div key={v} className={`pd-img ${v === view ? "on" : ""}`} aria-hidden={v !== view}><GarmentImage p={p} view={v} color={color} trim={trim} /></div>
          ))}
          {!p.photo && !p.drawn && <div className="pd-views" role="radiogroup" aria-label="View">
            {VIEWS.map((v) => <button key={v} type="button" role="radio" aria-checked={view === v} className={view === v ? "on" : ""} onClick={() => setView(v)}>{v[0].toUpperCase() + v.slice(1)}</button>)}
          </div>}
        </div>
        <div className="pd-info">
          <p className="eyebrow">{cat(p.category)}</p>
          <h2>{p.name}</h2>
          <p className="pd-tag">{p.tagline}</p>
          {p.colors ? (
            <>
              <p className="pd-l">Colour <em>{nameOf(color!)}</em></p>
              <Swatches list={p.colors} value={color!} onPick={setColor} label="Garment colour" />
              {p.trimColors && (
                <>
                  <p className="pd-l">Trim <em>{nameOf(trim!)}</em></p>
                  <Swatches list={p.trimColors} value={trim!} onPick={setTrim} label="Trim colour" />
                </>
              )}
              <p className="pd-note">Pick any colour, or use the rainbow swatch for an exact shade. We dye to your reference, so these are previews.</p>
            </>
          ) : <p className="pd-note">{p.fixed ? `${p.fixed} ` : ""}Other colours and finishes on request.</p>}
          <dl className="pd-spec">
            <div><dt>Fabric</dt><dd>{p.fabric}</dd></div>
            <div><dt>Weight</dt><dd>{p.weight}</dd></div>
            <div><dt>Options</dt><dd>{p.options}</dd></div>
            <div><dt>Decoration</dt><dd className="pd-chips">{p.decoration.map((d) => <span key={d}>{d}</span>)}</dd></div>
          </dl>
          <div className="pd-actions">
            <a className="pquote" href={to("clothing", `/?product=${p.id}#quote`)}>Request a quote<Arrow /></a>
            <a className="pd-full" href={to("clothing", `/products/${p.id}`)}>Product page</a>
            <div className="pd-nav">
              <button type="button" onClick={() => onNav(-1)} aria-label="Previous product"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg></button>
              <span>{index + 1} / {list.length}</span>
              <button type="button" onClick={() => onNav(1)} aria-label="Next product"><Arrow /></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProductCatalog({ products }: { products: Garment[] }) {
  const [filter, setFilter] = useState<"all" | Category>("all");
  const [open, setOpen] = useState<number | null>(null);
  const list = filter === "all" ? products : products.filter((p) => p.category === filter);
  const nav = (d: number) => setOpen((o) => (o === null ? o : (o + d + list.length) % list.length));
  const close = () => setOpen(null);
  useEffect(() => { setOpen(null); }, [filter]);
  const counts = (id: "all" | Category) => (id === "all" ? products.length : products.filter((p) => p.category === id).length);
  return (
    <section className="pc" aria-label="Product catalogue">
      <div className="pc-bar">
        <div className="wrap pc-bar-in">
          <div className="pc-filters" role="tablist" aria-label="Filter products">
            {categories.map((c) => (
              <button key={c.id} type="button" role="tab" aria-selected={filter === c.id} className={filter === c.id ? "on" : ""} onClick={() => setFilter(c.id)}>
                {c.label}<sup>{counts(c.id)}</sup>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="wrap">
        <ul className="pc-grid" key={filter}>
          {list.map((p, i) => <Card key={p.id} p={p} i={i} onOpen={() => setOpen(i)} />)}
        </ul>
      </div>
      {open !== null && <Detail index={open} list={list} onClose={close} onNav={nav} />}
    </section>
  );
}
