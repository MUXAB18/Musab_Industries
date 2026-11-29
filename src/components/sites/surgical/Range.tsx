/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { to, type Category } from "@/config/businesses";
import { INSTRUMENTS } from "../surgical-options";
import In from "../kit/In";
import Tilt from "../kit/Tilt";
import { Arrow, Ghost, Head } from "./parts";

/** The three instrument groups, each flown in across the slanted cut from the opening screen. */
export default function Range({ categories, blurbs = {}, title, lede }: { categories: Category[]; blurbs?: Record<string, string>; title: string; lede?: string }) {
  return (
    <section className="ss-sec ss-range" aria-labelledby="cat-h">
      <div className="wrap">
        <Head id="cat-h" title={title}>{lede}</Head>
        <ul className="ss-tiles">
          {categories.map((c, i) => {
            const shots = INSTRUMENTS.filter((s) => s.categoryId === c.id);
            return (
              <In as="li" key={c.id} className="ss-tile" style={{ "--i": i } as React.CSSProperties}>
                <Tilt className="ss-tile-in">
                  <div className="ss-stage" aria-hidden="true">
                    <span className="ss-wedge" />
                    <Ghost word={shots[0]?.word ?? c.label} />
                    <span className={`ss-shots n${shots.length}`}>
                      {shots.map((s, n) => <span key={s.id} className="ss-fly" style={{ "--n": n } as React.CSSProperties}><img src={s.image.src} width={s.image.width} height={s.image.height} alt="" loading="lazy" /></span>)}
                    </span>
                  </div>
                  <div className="ss-tile-text">
                    <h3><Link href={to("surgical", `/products/category/${c.id}`)}>{c.label}</Link></h3>
                    <p>{blurbs[c.id] ?? c.blurb}</p>
                    <ul aria-label={`${c.label} patterns`}>{c.sub.map((s) => <li key={s}>{s}</li>)}</ul>
                    <span className="ss-more" aria-hidden="true">View range <Arrow /></span>
                  </div>
                </Tilt>
              </In>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
