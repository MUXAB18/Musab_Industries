import Link from "next/link";
import { businesses, to } from "@/config/businesses";
import { clothingGarments } from "@/lib/catalog";
import In from "../kit/In";
import Tilt from "../kit/Tilt";
import { Arrow, Head, Rail, hungFor } from "./parts";

/** The three product lines, each on its own rail. */
export default async function Range() {
  const garments = await clothingGarments();
  return (
    <section id="lines" className="cs cs-sec" aria-labelledby="range-h">
      <div className="wrap">
        <Head id="range-h" title="What we make">Streetwear, uniforms and sportswear, made to your design and under your label.</Head>
        <ul className="cs-tiles">
          {businesses.clothing.categories.map((c, i) => (
            <In as="li" key={c.id} className={`cs-tile ${i === 0 ? "dark" : ""}`} style={{ "--i": i } as React.CSSProperties}>
              <Tilt className="cs-tile-in">
                <Rail items={hungFor(c.id, garments)} />
                <div className="cs-tile-text">
                  <h3><Link href={to("clothing", `/products/category/${c.id}`)}>{c.label}</Link></h3>
                  <p>{c.blurb}</p>
                  <ul aria-label={`${c.label} garments`}>{c.sub.map((s) => <li key={s}>{s}</li>)}</ul>
                  <span className="cs-more" aria-hidden="true">View range <Arrow /></span>
                </div>
              </Tilt>
            </In>
          ))}
        </ul>
      </div>
    </section>
  );
}
