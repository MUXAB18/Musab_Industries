"use client";
/* eslint-disable @next/next/no-img-element */

type Props = { src: string; alt: string; width?: number; height?: number; spot?: [number, number] };

/** An instrument under a magnifying glass. The glass rests on `spot` and follows the pointer. */
export default function Lens({ src, alt, width, height, spot = [0.5, 0.5] }: Props) {
  const rest = { "--ssx": `${spot[0] * 100}%`, "--ssy": `${spot[1] * 100}%` };
  const mask = { WebkitMaskImage: `url("${src}")`, maskImage: `url("${src}")` };
  const set = (el: HTMLElement, v: Record<string, string>) => Object.entries(v).forEach(([k, x]) => el.style.setProperty(k, x));
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const at = (v: number) => `${(Math.min(1, Math.max(0, v)) * 100).toFixed(1)}%`;
    set(e.currentTarget, { "--ssx": at((e.clientX - r.left) / r.width), "--ssy": at((e.clientY - r.top) / r.height) });
    e.currentTarget.classList.add("is-held");
  };
  const release = (e: React.PointerEvent<HTMLDivElement>) => { set(e.currentTarget, rest); e.currentTarget.classList.remove("is-held"); };
  return (
    <div className="ss-lens" style={rest as React.CSSProperties} onPointerMove={move} onPointerDown={move} onPointerLeave={release}>
      <div className="ss-layer">
        <img src={src} alt={alt} width={width} height={height} />
        <i className="ss-skin" style={mask} aria-hidden="true" />
      </div>
      {/* the same picture, enlarged and seen only through the glass */}
      <div className="ss-layer ss-zoom" aria-hidden="true">
        <img src={src} alt="" width={width} height={height} />
        <i className="ss-skin" style={mask} />
      </div>
      <span className="ss-glass" aria-hidden="true" />
    </div>
  );
}
