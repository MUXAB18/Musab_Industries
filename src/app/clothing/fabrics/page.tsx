import { to } from "@/config/businesses";
import type { Metadata } from "next";
import Header from "@/components/Header";
import SiteFooter from "@/components/SiteFooter";
import Reveal from "@/components/Reveal";
import FabricBolts from "@/components/FabricBolts";
import FabricStudio from "@/components/FabricStudio";
import { fabrics, site } from "@/config/site";
import { pairings } from "@/content/fabrics";

export const metadata: Metadata = {
  title: "Fabrics",
  description: "Jersey, piqué, French terry, fleece, rib, poly mesh, twill, denim and ripstop. Compare weight, breathability, warmth and decoration options before you order.",
  alternates: { canonical: "/fabrics" },
};
const D = (s: string) => ({ "--d": s }) as React.CSSProperties;

export default function Fabrics() {
  return (
    <>
      <Header />
      <main id="main">
        <section className="about-hero dark fb-hero" aria-labelledby="fb-top">
          <Reveal className="wrap">
            <p className="eyebrow rv-i">Fabrics</p>
            <h1 id="fb-top">
              <span className="mask"><span style={D(".1s")}>Start with the</span></span>
              <span className="mask"><span style={D(".25s")}>cloth. Everything</span></span>
              <span className="mask"><span style={D(".4s")}>else follows.</span></span>
            </h1>
            <p className="lede rv-i" style={D(".6s")}>{fabrics.length} fabrics, from 110 gsm poly mesh to 380 gsm denim. Look closely, compare them and see which decoration each one takes.</p>
          </Reveal>
          <div className="wrap"><FabricBolts fabrics={fabrics} /></div>
        </section>

        <section id="studio" className="fb-sec" aria-labelledby="studio-h">
          <div className="wrap">
            <Reveal>
              <p className="eyebrow rv-i">The fabric studio</p>
              <h2 id="studio-h"><span className="mask"><span style={D(".08s")}>Pick a fabric. Look closer.</span></span></h2>
            </Reveal>
            <FabricStudio fabrics={fabrics} />
          </div>
        </section>

        <section className="fb-pair" aria-labelledby="pair-h">
          <Reveal className="wrap">
            <p className="eyebrow rv-i">Where to start</p>
            <h2 id="pair-h"><span className="mask"><span style={D(".08s")}>The right fabric for the garment</span></span></h2>
            <ul className="fb-pair-list">
              {pairings.map((p, i) => {
                const f = fabrics.find((x) => x.id === p.fabric)!;
                return (
                  <li key={p.garment} className="rv-i" style={D(`${0.12 + i * 0.06}s`)}>
                    <span className="fb-pair-chip" style={{ backgroundImage: `url(/fabrics/t-${f.id}.webp)` }} aria-hidden="true" />
                    <span className="fb-pair-g">{p.garment}</span>
                    <span className="fb-pair-f"><b>{f.name}</b><i>{f.gsm}</i></span>
                    <span className="fb-pair-w">{p.why}</span>
                  </li>
                );
              })}
            </ul>
            <p className="fb-foot">Ratings on this page are typical values for each fabric family. Exact figures depend on yarn, knit and finish, so we confirm them with a swatch or sample.</p>
          </Reveal>
        </section>

        <section className="dark prod-cta" aria-labelledby="fcta-h">
          <Reveal className="wrap">
            <h2 id="fcta-h"><span className="mask"><span style={D(".08s")}>Not sure which one fits?</span></span></h2>
            <p className="lede rv-i" style={D(".25s")}>Tell us the garment, the use and your budget. We will suggest a fabric and send a swatch or a sample in {site.sampleDays} days.</p>
            <a className="pquote rv-i" style={D(".4s")} href={to("clothing", "/#quote")}>Ask about fabrics
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </a>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
