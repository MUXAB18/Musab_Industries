import Link from "next/link";
import type { Slug } from "@/config/businesses";
import LeatherScene from "./LeatherScene";
import ClothingScene from "./ClothingScene";
import SurgicalScene from "./SurgicalScene";

export type Door = { slug: Slug; href: string; name: [string, string]; line: string; action: string };

/** Three ordinary links. Each website is fetched ahead of time, so it opens as soon as its door is pressed. */
export default function Doors({ doors }: { doors: Door[] }) {
  return (
    <ul className="doors">
      {doors.map((d, i) => (
          <li key={d.slug} className={`door door-${d.slug}`} style={{ "--i": i } as React.CSSProperties}>
            <Link href={d.href} prefetch>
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
