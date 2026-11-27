import { to } from "@/config/businesses";
import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import SiteFooter from "@/components/SiteFooter";
import Reveal from "@/components/Reveal";
import { Journey, CountUp } from "@/components/AboutStory";
import { lines, site as defaults, steps } from "@/config/site";
import { getFacts } from "@/lib/settings";

const GARMENTS = ["T-shirts", "Hoodies", "Denim", "Jackets", "Blazers", "Medical scrubs", "Work jackets", "Jerseys", "Team wear", "Activewear", "Track suits", "Shorts"];

export const metadata: Metadata = { title: "About us", description: "Musab Industries makes streetwear, uniforms, sportswear and private label garments from sample to shipped cartons.", alternates: { canonical: "/about" } };

export default async function About() {
  const f = await getFacts("clothing");
  const site = { ...defaults, minOrder: f.moq, sampleDays: f.sampleDays };
  return (
    <>
      <Header />
      <main id="main">
        <section className="about-hero dark" aria-labelledby="about-top">
          <Reveal className="wrap">
            <p className="eyebrow rv-i">About us</p>
            <h1 id="about-top">
              <span className="mask"><span style={{ "--d": ".1s" } as React.CSSProperties}>Made with care,</span></span>
              <span className="mask"><span style={{ "--d": ".25s" } as React.CSSProperties}>checked against</span></span>
              <span className="mask"><span style={{ "--d": ".4s" } as React.CSSProperties}>one standard.</span></span>
            </h1>
            <svg className="ah-thread" viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 22 C 150 4, 300 40, 450 22 S 750 4, 900 22 S 1100 38, 1200 18" /></svg>
            <p className="lede rv-i" style={{ "--d": ".7s" } as React.CSSProperties}>{site.name} makes streetwear, uniforms, sportswear and private label garments for brands, teams and businesses.</p>
          </Reveal>
          <div className="marquee" aria-hidden="true">
            <div className="marquee-in">{[...GARMENTS, ...GARMENTS].map((g, i) => <span key={g + i}>{g}</span>)}</div>
          </div>
        </section>

        <section className="screen" aria-labelledby="journey-h">
          <Reveal className="wrap">
            <p className="eyebrow rv-i">How an order moves</p>
            <h2 id="journey-h"><span className="mask"><span style={{ "--d": ".08s" } as React.CSSProperties}>From tech pack to shipped cartons</span></span></h2>
            <Journey steps={steps} />
          </Reveal>
        </section>

        <section id="about" className="about-sec alt" aria-labelledby="about-h">
          <Reveal className="wrap">
            <div className="about">
              <div>
                <h2 id="about-h"><span className="mask"><span style={{ "--d": ".08s" } as React.CSSProperties}>Your production team, not just a factory</span></span></h2>
                <p className="lede rv-i" style={{ "--d": ".3s" } as React.CSSProperties}>Musab Industries makes streetwear, uniforms, sportswear and private label garments for brands, teams and businesses. Bring a sketch, a reference garment or a full tech pack, and we take it from sample to shipped cartons.</p>
                <a href={to("clothing", "/blog")} className="about-link rv-i" style={{ "--d": ".45s" } as React.CSSProperties}>Read our guides
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </a>
              </div>
              <ul className="principles">
                <li className="rv-i" style={{ "--d": ".25s" } as React.CSSProperties}><b>Samples before bulk</b><span>Nothing goes into a bulk run until you have approved a sample in your own fabric.</span></li>
                <li className="rv-i" style={{ "--d": ".4s" } as React.CSSProperties}><b>One approved standard</b><span>The approved sample is the reference every piece is measured against.</span></li>
                <li className="rv-i" style={{ "--d": ".55s" } as React.CSSProperties}><b>A person on every request</b><span>Each quote request is read by a person and answered by email.</span></li>
              </ul>
            </div>
          </Reveal>
        </section>

        <section className="dark about-nums" aria-label="Order terms at a glance">
          <Reveal className="wrap">
            <div className="cu-row">
              <CountUp to={site.minOrder} label="pieces minimum per style" />
              <CountUp to={site.sampleDays} suffix=" days" label="to a first sample" />
              <CountUp to={4} suffix="" label="product lines, one standard" />
            </div>
            <ul className="about-lines">
              {lines.map((l) => <li key={l.id}><b>{l.title}</b><span>{l.items}</span></li>)}
            </ul>
          </Reveal>
        </section>

        <section className="about-cta" aria-label="Start a sample">
          <div className="wrap">
            <p>Ready to start a sample? Tell us what you need made.</p>
            <Link href={to("clothing", "/#quote")} className="pquote">Request a quote<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
