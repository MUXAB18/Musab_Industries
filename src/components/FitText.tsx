"use client";
import { useLayoutEffect, useRef } from "react";

// Scales the text so it spans the full width of its container, edge to edge.
export default function FitText({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLSpanElement>(null);
  const txt = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const b = box.current!, t = txt.current!;
    const fit = () => {
      t.style.fontSize = "100px";
      const w = t.getBoundingClientRect().width;
      if (w > 0) t.style.fontSize = `${(100 * b.clientWidth) / w}px`;
    };
    fit();
    document.fonts?.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(b);
    return () => ro.disconnect();
  }, []);
  return (
    <span ref={box} className="fit-box">
      <span ref={txt} className="fit-txt">{children}</span>
    </span>
  );
}
