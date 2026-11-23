"use client";
import { useEffect, useRef } from "react";

export default function ReadProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const f = () => {
      const h = document.documentElement; const max = h.scrollHeight - h.clientHeight;
      bar.current?.style.setProperty("--rp", String(max > 0 ? Math.min(1, h.scrollTop / max) : 0));
    };
    f(); window.addEventListener("scroll", f, { passive: true }); window.addEventListener("resize", f);
    return () => { window.removeEventListener("scroll", f); window.removeEventListener("resize", f); };
  }, []);
  return <div className="rprog" ref={bar} aria-hidden="true"><i /></div>;
}
