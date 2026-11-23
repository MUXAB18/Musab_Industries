"use client";
import { useEffect, useRef, useState } from "react";

type Step = { n: string; title: string; text: string };

/** Scroll-linked production journey: a needle stitches down the line as you read. */
export function Journey({ steps }: { steps: Step[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = box.current; if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const calc = () => {
      raf = 0;
      const r = el.getBoundingClientRect(), vh = window.innerHeight;
      const raw = (vh * 0.55 - r.top) / r.height;
      const v = Math.min(1, Math.max(0, raw));
      setP(reduce ? 1 : v);
      setActive(Math.min(steps.length - 1, Math.floor(v * steps.length * 0.999)));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    calc(); window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, [steps.length]);

  return (
    <div className="journey" ref={box} style={{ "--p": p } as React.CSSProperties}>
      <div className="j-side" aria-hidden="true">
        <div className="j-big"><span key={active}>{steps[active].n}</span></div>
        <p key={"t" + active}>{steps[active].title}</p>
      </div>
      <ol className="j-list">
        <span className="j-track" aria-hidden="true"><i /></span>
        {steps.map((s, i) => (
          <li key={s.n} className={i < active ? "past" : i === active ? "now" : ""}>
            <span className="j-dot" aria-hidden="true" />
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Counts up once when scrolled into view. */
export function CountUp({ to, suffix = "", label }: { to: number; suffix?: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(to); return; }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      const t0 = performance.now(), dur = 1400;
      const tick = (t: number) => { const k = Math.min(1, (t - t0) / dur); setN(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }, { threshold: 0.5 });
    io.observe(el); return () => io.disconnect();
  }, [to]);
  return <div ref={ref} className="cu"><b>{n}{suffix}</b><span>{label}</span></div>;
}
