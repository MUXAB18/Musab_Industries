import { to } from "@/config/businesses";
import type { Metadata } from "next";
import Header from "@/components/Header";
import SiteFooter from "@/components/SiteFooter";
import Reveal from "@/components/Reveal";
import ProductCatalog from "@/components/ProductCatalog";
import { decorations } from "@/config/site";
import { getFacts } from "@/lib/settings";
import { products } from "@/content/products";

export const metadata: Metadata = {
  title: "Products",
  description: "T-shirts, hoodies, denim and leather jackets, blazers, scrubs, work jackets, jerseys, team wear, track suits and shorts, made to your design by Musab Industries.",
  alternates: { canonical: "/products" },
};

const D = (s: string) => ({ "--d": s }) as React.CSSProperties;

export default async function Products() {
  const f = await getFacts("clothing");
  const site = { minOrder: f.moq, sampleDays: f.sampleDays, leadWeeks: f.leadWeeks };
  return (
    <>
      <Header />
      <main id="main">
        <section className="about-hero dark prod-hero" aria-labelledby="prod-top">
          <Reveal className="wrap">
            <p className="eyebrow rv-i">Products</p>
            <h1 id="prod-top">
              <span className="mask"><span style={D(".1s")}>Every garment,</span></span>
              <span className="mask"><span style={D(".25s")}>made to your</span></span>
              <span className="mask"><span style={D(".4s")}>specification.</span></span>
            </h1>
            <p className="lede rv-i" style={D(".6s")}>{products.length} garments across streetwear, uniforms and sportswear. Open any piece to turn it, try colours and see the fabric, weight and decoration options.</p>
            <ul className="prod-facts rv-i" style={D(".75s")}>
              <li><b>{site.minOrder}</b><span>pieces minimum per style</span></li>
              <li><b>{site.sampleDays} days</b><span>to a first sample</span></li>
              <li><b>{site.leadWeeks} weeks</b><span>bulk production</span></li>
            </ul>
          </Reveal>
        </section>

        <ProductCatalog />

        <section className="prod-deco" aria-labelledby="deco-h">
          <Reveal className="wrap">
            <p className="eyebrow rv-i">Finishing</p>
            <h2 id="deco-h"><span className="mask"><span style={D(".08s")}>Decorated the way your brand needs</span></span></h2>
            <ul className="prod-deco-grid">
              {decorations.map((d, i) => (
                <li key={d.id} className="rv-i" style={D(`${0.15 + i * 0.07}s`)}><b>{d.label}</b><span>{d.note}</span></li>
              ))}
            </ul>
          </Reveal>
        </section>

        <section className="dark prod-cta" aria-labelledby="cta-h">
          <Reveal className="wrap">
            <h2 id="cta-h"><span className="mask"><span style={D(".08s")}>Found what you need?</span></span></h2>
            <p className="lede rv-i" style={D(".25s")}>Send a sketch, a reference garment or a tech pack and we will reply with a quote and a sample plan.</p>
            <a className="pquote rv-i" style={D(".4s")} href={to("clothing", "/#quote")}>Request a quote
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </a>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
