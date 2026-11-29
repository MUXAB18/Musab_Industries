"use client";
import { useEffect, useRef, useState } from "react";
import Draw, { type Drawing } from "./Draw";

/** The full process: a line follows the scroll and each stage is marked when reached. `p` is the website's class prefix. */
export default function Journey({ p, steps, stages }: { p: string; steps: { title: string; text: string }[]; stages: Drawing[] }) {
  const list = useRef<HTMLOListElement>(null);
  // -1 until the script runs: the page then shows every stage as finished.
  const [at, setAt] = useState(-1);

  useEffect(() => {
    const el = list.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = window.innerHeight * 0.6, box = el.getBoundingClientRect();
      el.style.setProperty("--p", String(Math.min(1, Math.max(0, (line - box.top) / box.height))));
      const reached = [...el.querySelectorAll("li")].filter((li) => li.getBoundingClientRect().top < line).length;
      // At the very end of the page the last stages cannot scroll up to the line, so they count as reached.
      const end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      setAt(end ? steps.length - 1 : Math.max(0, reached - 1));
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(read); };
    read();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(frame); };
  }, [steps.length]);

  const now = Math.max(0, at);
  return (
    <div className={`${p}-journey ${at >= 0 ? "is-live" : ""}`}>
      <div className={`${p}-j-side`} aria-hidden="true">
        <b key={`n${now}`}>{now + 1}</b>
        <span key={`d${now}`}><Draw p={p} art={stages[now % stages.length]} /></span>
        <p key={`t${now}`}>{steps[now]?.title}</p>
      </div>
      <ol ref={list}>
        {steps.map((s, i) => (
          <li key={s.title} className={at < 0 || i <= at ? "done" : ""}>
            <span className={`${p}-rivet`} aria-hidden="true">{i + 1}</span>
            <h2>{s.title}</h2>
            <p>{s.text}</p>
            <Draw p={p} art={stages[i % stages.length]} />
          </li>
        ))}
      </ol>
    </div>
  );
}
