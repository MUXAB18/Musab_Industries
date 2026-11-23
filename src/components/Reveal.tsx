"use client";
import { useEffect, useRef } from "react";

/** Adds `.in` once the block scrolls into view. Children opt in with `.rv-i`, `.mask`, or `.rv-line`. */
export default function Reveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      el.classList.add("in");
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add("in"); io.disconnect(); }
    }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`rv ${className}`}>
      {children}
      <noscript><style>{`.rv .rv-i,.rv .mask>span{opacity:1!important;transform:none!important}.rv .rv-line::before{transform:none!important}`}</style></noscript>
    </div>
  );
}
