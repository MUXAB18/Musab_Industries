"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Slug } from "@/config/businesses";
import LeatherScene from "./LeatherScene";
import ClothingScene from "./ClothingScene";
import SurgicalScene from "./SurgicalScene";

export type Door = { slug: Slug; href: string; name: [string, string]; line: string; action: string };

const OPEN_MS = 680;

export default function Doors({ doors }: { doors: Door[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<Slug | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    // Coming back with the browser's Back button must show all three doors again.
    const reset = () => setPicked(null);
    window.addEventListener("pageshow", reset);
    const pending = timers.current;
    return () => { window.removeEventListener("pageshow", reset); pending.forEach(clearTimeout); };
  }, []);

  const open = (e: React.MouseEvent, d: Door) => {
    // New tab, new window and reduced motion behave like any ordinary link.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || window.matchMedia("(prefers-reduced-motion: reduce), (max-width: 820px)").matches) return;
    e.preventDefault();
    if (picked) return;
    setPicked(d.slug);
    timers.current.push(
      window.setTimeout(() => (d.href.startsWith("http") ? window.location.assign(d.href) : router.push(d.href)), OPEN_MS),
      window.setTimeout(() => setPicked(null), 8000),
    );
  };

  return (
    <ul className={`doors ${picked ? "opening" : ""}`}>
      {doors.map((d, i) => (
          <li key={d.slug} className={`door door-${d.slug} ${picked === d.slug ? "picked" : ""}`} style={{ "--i": i } as React.CSSProperties}>
            <Link href={d.href} onClick={(e) => open(e, d)}>
              {d.slug === "clothing" ? <ClothingScene /> : d.slug === "leather" ? <LeatherScene /> : <SurgicalScene />}
              <span className="door-text">
                <h2><span>{d.name[0]}</span> <span>{d.name[1]}</span></h2>
                <span className="door-line">{d.line}</span>
                <span className="door-go">{d.action}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </span>
              </span>
            </Link>
          </li>
      ))}
    </ul>
  );
}
