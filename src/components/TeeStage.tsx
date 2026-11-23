"use client";
import { useRef } from "react";

export type Garment = "tee" | "hoodie" | "denim" | "jacket" | "blazer" | "scrubs" | "industrial" | "jersey" | "team" | "active" | "track" | "trackpants" | "shorts";
const RAW: Garment[] = ["denim", "jacket", "blazer", "scrubs", "industrial"];
type Props = { kind: number; color: string; trim?: string; view: number; onView: (v: number) => void; garment?: Garment };
const VIEW_IDS = ["front", "side", "back"] as const;
const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (0.2126 * (n >> 16 & 255) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255; };

type P = { x: number; y: number };
const Logo = ({ x, y, w, r = 0, light }: P & { w: number; r?: number; light: boolean }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img className="dec" src={light ? "/logo-icon-navy.png" : "/logo-mark.png"} alt="" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, transform: `translate(-50%,-50%) rotate(${r}deg)` }} />
);
const Txt = ({ x, y, s, children, w = 700, sp = 0.06, r = 0 }: P & { s: number; children: React.ReactNode; w?: number; sp?: number; r?: number }) => (
  <span className="dec dec-t" style={{ left: `${x}%`, top: `${y}%`, fontSize: `${s}cqw`, fontWeight: w, letterSpacing: `${sp}em`, transform: `translate(-50%,-50%) rotate(${r}deg)` }}>{children}</span>
);

function Decals({ kind, view, light, garment }: { kind: number; view: string; light: boolean; garment: Garment }) {
  if (garment === "denim" || garment === "jacket") return null;
  if (garment === "shorts") return view === "front" ? <Logo x={70.4} y={66.6} w={7} light={light} /> : null;
  if (garment === "trackpants") return view === "front" ? <Logo x={40.2} y={39.6} w={6.5} light={light} /> : null;
  if (garment === "track") return view === "front" ? <Logo x={62} y={33} w={7} light={light} /> : null;
  if (garment === "active") return view === "front" ? <Logo x={50} y={34} w={9} light={light} /> : null;
  if (garment === "team") return view === "front" ? <Logo x={50} y={39.5} w={11} light={light} /> : null;
  if (garment === "jersey") return view === "front" ? <Logo x={50} y={39.5} w={11} light={light} /> : null;
  if (garment === "industrial") return view === "front" ? <Logo x={63.3} y={43.7} w={7.8} light={false} /> : null;
  if (garment === "scrubs") return view === "front" ? <Logo x={64.3} y={30} w={9} light={false} /> : null;
  if (garment === "blazer") return view === "front" ? <Logo x={64.1} y={43.3} w={7.6} light={false} /> : null;
  if (garment === "hoodie") {
    if (view === "front") return <><Logo x={50} y={50.5} w={17} light={light} /><Txt x={50} y={59} s={3.3} w={800} sp={0.12}>MUSAB</Txt></>;
    if (view === "back") return <><Txt x={50} y={47.5} s={5.4} w={900} sp={0.07}>MUSAB</Txt><Txt x={50} y={52.5} s={2.1} w={600} sp={0.3}>INDUSTRIES</Txt></>;
    return <Logo x={29.9} y={44.5} w={6.5} r={-8} light={light} />;
  }
  if (view === "front") {
    if (kind === 0) return <><Logo x={50} y={35} w={21} light={light} /><Txt x={50} y={43.5} s={3.4} w={800} sp={0.12}>MUSAB</Txt></>;
    if (kind === 1) return <Logo x={63} y={31} w={9.5} light={light} />;
    if (kind === 2) return <><Logo x={50} y={28.5} w={8} light={light} /><Txt x={50} y={39.5} s={17} w={900} sp={0.02}>10</Txt></>;
    return <div className="dec dec-box" style={{ left: "50%", top: "38%", width: "31.5%", height: "6.2%" }}><span>YOUR LOGO HERE</span></div>;
  }
  if (view === "back") {
    if (kind === 0) return <><Txt x={50} y={28} s={5.2} w={900} sp={0.07}>MUSAB</Txt><Txt x={50} y={32.5} s={2.1} w={600} sp={0.3}>INDUSTRIES</Txt></>;
    if (kind === 1) return <Txt x={50} y={24.5} s={2.3} w={700} sp={0.2}>MUSAB INDUSTRIES</Txt>;
    if (kind === 2) return <><Txt x={50} y={21.5} s={2.6} w={800} sp={0.3}>MUSAB</Txt><Txt x={50} y={34} s={22} w={900} sp={0.02}>10</Txt></>;
    return <div className="dec dec-label" style={{ left: "50%", top: "19.5%", width: "13%", height: "3.6%" }}><span>YOUR LABEL</span></div>;
  }
  if (kind === 2) return <Txt x={75.8} y={38.4} s={3.6} w={900} sp={0.02} r={-14}>10</Txt>;
  if (kind === 3) return <div className="dec dec-box" style={{ left: "75.8%", top: "38.4%", width: "8%", height: "7%", transform: "translate(-50%,-50%) rotate(-12deg)" }}><span>LOGO</span></div>;
  return <Logo x={75.8} y={38.4} w={5.6} r={-12} light={light} />;
}

export default function TeeStage({ kind, color, trim = "#14264d", view, onView, garment = "tee" }: Props) {
  const light = lum(color) > 0.55;
  const drag = useRef<{ x: number; v: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const down = (e: React.PointerEvent) => { drag.current = { x: e.clientX, v: view }; (e.target as Element).setPointerCapture?.(e.pointerId); };
  const move = (e: React.PointerEvent) => {
    const el = box.current;
    if (el && e.pointerType === "mouse") {
      const b = el.getBoundingClientRect();
      el.style.setProperty("--ry", `${((e.clientX - b.left) / b.width - 0.5) * 9}deg`);
      el.style.setProperty("--rx", `${-((e.clientY - b.top) / b.height - 0.5) * 5}deg`);
    }
    if (!drag.current) return;
    const steps = Math.round((drag.current.x - e.clientX) / 80);
    const v = (((drag.current.v + steps) % 3) + 3) % 3;
    if (v !== view) onView(v);
  };
  const up = () => { drag.current = null; };
  const leave = () => { drag.current = null; box.current?.style.setProperty("--ry", "0deg"); box.current?.style.setProperty("--rx", "0deg"); };

  return (
    <div className="tee-wrap" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={leave} role="img" aria-label={`${["Front", "Side", "Back"][view]} view of a custom ${garment === "hoodie" ? "hoodie" : garment === "denim" ? "denim jacket" : garment === "jacket" ? "leather jacket" : garment === "blazer" ? "corporate blazer" : garment === "scrubs" ? "medical scrub top" : garment === "industrial" ? "industrial work jacket" : garment === "jersey" ? "sports jersey" : garment === "team" ? "team shirt" : garment === "active" ? "activewear top" : garment === "track" ? "track jacket" : garment === "trackpants" ? "track trousers" : garment === "shorts" ? "sports shorts" : "t-shirt"}. Drag sideways to turn it.`}>
      <div className="tee" ref={box} style={{ "--c": color, "--c2": trim } as React.CSSProperties}>
        <div className="tee-shadow" aria-hidden="true" />
        {VIEW_IDS.map((id, i) => (
          <div key={id} className={`tee-view ${i === view ? "on" : ""} ${i < view ? "before" : ""} ${RAW.includes(garment) ? "raw" : ""}`} aria-hidden={i !== view}>
            <span className="tee-tint" style={{ WebkitMaskImage: `url(/${garment}-${id}${garment === "jersey" || garment === "team" || garment === "track" || garment === "trackpants" || garment === "shorts" ? "-tint" : ""}.webp)`, maskImage: `url(/${garment}-${id}${garment === "jersey" || garment === "team" || garment === "track" || garment === "trackpants" || garment === "shorts" ? "-tint" : ""}.webp)` }} />
            {(garment === "team" || garment === "track" || garment === "trackpants" || garment === "shorts") && <span className="tee-tint tee-tint2" style={{ WebkitMaskImage: `url(/${garment}-${id}-tint2.webp)`, maskImage: `url(/${garment}-${id}-tint2.webp)` }} />}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="tee-img" src={`/${garment}-${id}.webp`} alt="" draggable={false} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="tee-hi" src={`/${garment}-${id}.webp`} alt="" draggable={false} />
            <div className={`tee-decals ${light ? "ink-dark" : "ink-light"}`}><Decals kind={kind} view={id} light={light} garment={garment} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
