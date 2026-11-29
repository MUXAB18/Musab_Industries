import Link from "next/link";
import { to, type Category } from "@/config/businesses";
import { SHOWCASE } from "../leather-options";
import In from "../kit/In";
import Tilt from "../kit/Tilt";
import { Arrow, Head, StoneWord } from "./parts";

/** The three product lines, each photograph set down on the rock in front of its name. */
export default function Range({ categories, blurbs = {}, title, lede }: { categories: Category[]; blurbs?: Record<string, string>; title: string; lede?: string }) {
  // Same order as the tabs on the opening screen.
  const order = (c: Category) => { const i = SHOWCASE.findIndex((s) => s.categoryId === c.id); return i < 0 ? SHOWCASE.length : i; };
  return (
    <section className="ls-sec ls-range" aria-labelledby="cat-h">
      <div className="wrap">
        <Head id="cat-h" title={title}>{lede}</Head>
        <ul className="ls-tiles">
          {[...categories].sort((a, b) => order(a) - order(b)).map((c, i) => {
            const shot = SHOWCASE.find((s) => s.categoryId === c.id);
            return (
              <In as="li" key={c.id} className={`ls-tile ls-tile-${c.id}`} style={{ "--i": i } as React.CSSProperties}>
                <Tilt className="ls-tile-in">
                  <div className="ls-stage" aria-hidden="true">
                    <StoneWord word={c.label} id={c.id} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="ls-rock" src="/hero/rock.webp" width={1302} height={144} alt="" loading="lazy" />
                    <span className="ls-shadow" />
                    {shot && (
                      <span className="ls-drop">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img className="ls-photo" src={shot.image.src} width={shot.image.width} height={shot.image.height} alt="" loading="lazy" />
                      </span>
                    )}
                  </div>
                  <div className="ls-tile-text">
                    <h3><Link href={to("leather", `/products/category/${c.id}`)}>{c.label}</Link></h3>
                    <p>{blurbs[c.id] ?? c.blurb}</p>
                    <ul aria-label={`${c.label} styles`}>{c.sub.map((s) => <li key={s}>{s}</li>)}</ul>
                    <span className="ls-more" aria-hidden="true">View range <Arrow /></span>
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
