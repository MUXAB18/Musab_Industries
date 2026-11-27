"use client";
import { useEffect, useRef } from "react";

const loaded = new Map<string, Promise<HTMLImageElement>>();
const load = (src: string) => {
  if (!loaded.has(src)) loaded.set(src, new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; }));
  return loaded.get(src)!;
};

/** Re-colours a black leather photo: leather tones follow the chosen colour, bright metal stays as it was. */
function recolor(ctx: CanvasRenderingContext2D, w: number, h: number, hex: string) {
  const base = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const data = ctx.getImageData(0, 0, w, h), p = data.data;
  for (let k = 0; k < p.length; k += 4) {
    if (!p[k + 3]) continue;
    const lum = (0.2126 * p[k] + 0.7152 * p[k + 1] + 0.0722 * p[k + 2]) / 255;
    const metal = Math.min(1, Math.max(0, (lum - 0.46) / 0.22));
    const t = Math.min(1, Math.pow(lum / 0.44, 0.82));
    for (let c = 0; c < 3; c++) {
      const tone = t < 0.45 ? base[c] * (0.22 + (t / 0.45) * 0.78) : base[c] + (255 - base[c]) * ((t - 0.45) / 0.55) * 0.5;
      p[k + c] = tone * (1 - metal) + p[k + c] * metal;
    }
  }
  ctx.putImageData(data, 0, 0);
}

type Props = { src: string; width: number; height: number; color: string | null; className: string };

/** A still product photo. `color` null shows it as it was taken. */
export default function LeatherPhoto({ src, width, height, color, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    load(src).then((img) => {
      const ctx = ref.current?.getContext("2d", { willReadFrequently: true });
      if (!live || !ctx) return;
      ctx.clearRect(0, 0, width, height); ctx.drawImage(img, 0, 0, width, height);
      if (color) recolor(ctx, width, height, color);
    }).catch(() => undefined);
    return () => { live = false; };
  }, [src, width, height, color]);
  return <canvas ref={ref} width={width} height={height} className={className} aria-hidden="true" />;
}
