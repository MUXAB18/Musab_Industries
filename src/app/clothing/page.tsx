import Header from "@/components/Header";
import FitText from "@/components/FitText";
import QuoteForm from "@/components/QuoteForm";
import Mark from "@/components/Mark";
import Reveal from "@/components/Reveal";
import ProductShowcase from "@/components/ProductShowcase";
import SwatchFan from "@/components/SwatchFan";
import Faq from "@/components/Faq";
import SiteFooter from "@/components/SiteFooter";
import { decorations, fabrics, faqs, lines, site as defaults, steps } from "@/config/site";
import { getFacts } from "@/lib/settings";
import { GROUP_NAME, siteUrl } from "@/config/businesses";


const stepWords = ["One", "Two", "Three", "Four", "Five"];

function StepArt({ i }: { i: number }) {
  if (i === 0) return (
    <div className="art-sheet">
      <i style={{ width: "72%" }} /><i style={{ width: "90%" }} /><i style={{ width: "58%" }} />
      <svg viewBox="0 0 64 48" width="64" height="48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M20 6l-12 7 5 9 5-3v26h28V19l5 3 5-9-12-7c-1 4-5 7-10 7s-9-3-10-7z" /></svg>
    </div>
  );
  if (i === 1) return (
    <svg className="art-svg" viewBox="0 0 200 110" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5 5" strokeLinejoin="round">
      <path d="M30 14c6 8 22 8 28 0l22 10-8 18-10-4v52H26V38l-10 4-8-18z" />
      <path d="M118 22h58a8 8 0 018 8v52a8 8 0 01-8 8h-58a8 8 0 01-8-8V30a8 8 0 018-8z" />
      <path d="M126 40h42M126 52h30" strokeDasharray="none" opacity=".5" />
    </svg>
  );
  if (i === 2) return (
    <div className="art-layers">
      <b /><b /><b><svg viewBox="0 0 120 12" width="100%" height="12" preserveAspectRatio="none"><path d="M0 6h120" stroke="currentColor" strokeWidth="2" strokeDasharray="6 5" strokeLinecap="round" /></svg></b>
    </div>
  );
  if (i === 3) return (
    <div className="art-tags"><span>Pressing</span><span className="on">Final check</span><span>Labels</span></div>
  );
  return (
    <svg className="art-svg" viewBox="0 0 200 110" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M52 40l48-20 48 20v46l-48 20-48-20z" fill="#fff" />
      <path d="M52 40l48 20 48-20M100 60v46" />
      <path d="M76 30l48 20v14" />
    </svg>
  );
}

export const metadata = { alternates: { canonical: siteUrl("clothing") } };

export default async function Home() {
  const f = await getFacts("clothing");
  const site = { ...defaults, email: f.email, minOrder: f.moq, sampleDays: f.sampleDays, leadWeeks: f.leadWeeks };
  const stepTags = ["Tech pack in", `Sample in ${site.sampleDays} days`, "Dedicated lines", "Checked per lot", "Full paperwork"];
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Organization", name: site.name, legalName: GROUP_NAME, url: siteUrl("clothing"), email: site.email,
    address: { "@type": "PostalAddress", addressLocality: "Sialkot", addressCountry: "PK" },
    description: "Custom clothing manufacturer: streetwear, uniforms, sportswear and private label.",
  };
  return (
    <>
      <Header />
      <main id="main">
        <section id="top" className="hero2 dark" aria-label="Introduction">
          <div className="hero2-text wrap" data-enter>
            <h1>
              <span className="h1-small">Custom clothing</span>
              <span className="h1-giant"><FitText>Manufacturer</FitText></span>
            </h1>
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="hero2-shirt" src="/shirt.webp" width={978} height={1120} fetchPriority="high" alt="White polo shirt with navy collar and cuffs and the Musab logo on the chest" />

          <div className="stat left">
            <b>{site.minOrder}</b>
            <span>pieces minimum per style</span>
            <p className="descr">Streetwear, uniforms, sportswear and private label, cut and sewn to your tech pack for brands, teams and businesses.</p>
          </div>
          <div className="stat right">
            <b>{site.sampleDays} days</b>
            <span>to your first sample, approved before bulk</span>
          </div>

          <div className="touch">
            <p>Get in touch:</p>
            <div className="icons">
              <a className="icon-btn" href={`mailto:${site.email}`} aria-label="Email Musab Industries">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
              </a>
              <a className="icon-btn" href="#quote" aria-label="Open the quote form">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z" /></svg>
              </a>
            </div>
          </div>

          <a href="#lines" className="cta">See product lines
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </a>
        </section>

        <section id="lines" className="screen" aria-labelledby="lines-h">
          <Reveal className="wrap">
            <div className="lines-top">
              <div>
                <p className="eyebrow rv-i">Product lines</p>
                <h2 id="lines-h">
                  <span className="mask"><span style={{ "--d": ".08s" } as React.CSSProperties}>Four lines.</span></span>
                  <span className="mask"><span style={{ "--d": ".2s" } as React.CSSProperties}>One production floor.</span></span>
                </h2>
              </div>
              <p className="lede rv-i" style={{ "--d": ".35s" } as React.CSSProperties}>Each line runs on its own sewing setup, so a uniform order never waits behind a streetwear drop.</p>
            </div>
            <ProductShowcase lines={lines.filter((l) => l.id !== "private-label")} facts={{ minOrder: site.minOrder, sampleDays: site.sampleDays, leadWeeks: site.leadWeeks }} />
          </Reveal>
        </section>

        <section id="fabrics" className="screen alt" aria-labelledby="fabrics-h">
          <Reveal className="wrap">
            <p className="eyebrow rv-i">Fabrics and decoration</p>
            <h2 id="fabrics-h">
              <span className="mask"><span style={{ "--d": ".08s" } as React.CSSProperties}>Fabrics matched</span></span>
              <span className="mask"><span style={{ "--d": ".2s" } as React.CSSProperties}>to the garment</span></span>
            </h2>
            <p className="lede rv-i" style={{ "--d": ".4s" } as React.CSSProperties}>Pick a swatch to see its weight, hand feel and what it is best used for.</p>
            <SwatchFan fabrics={fabrics} decorations={decorations} />
          </Reveal>
        </section>

        <section id="process" className="screen" aria-labelledby="process-h">
          <Reveal className="wrap">
            <p className="eyebrow rv-i">Production process</p>
            <h2 id="process-h" className="center-h">
              <span className="mask"><span style={{ "--d": ".08s" } as React.CSSProperties}>From tech pack to shipped cartons</span></span>
            </h2>
            <p className="lede center rv-i" style={{ "--d": ".25s" } as React.CSSProperties}>Five stages, one approved sample as the standard for every piece.</p>
            <div className="steps-row">
              {steps.map((s, i) => (
                <article className="step-card rv-i" key={s.n} style={{ "--d": `${0.3 + i * 0.12}s` } as React.CSSProperties}>
                  <p className="step-label">Step {stepWords[i]}</p>
                  <h3>{s.title}</h3>
                  <p className="step-text">{s.text}</p>
                  <div className="step-art" aria-hidden="true"><StepArt i={i} /></div>
                  <span className="step-pill">{stepTags[i]}</span>
                </article>
              ))}
            </div>
          </Reveal>
        </section>

        <section id="terms" className="screen" aria-labelledby="terms-h">
          <Reveal className="wrap">
            <p className="eyebrow rv-i">Order terms</p>
            <h2 id="terms-h">
              <span className="mask"><span style={{ "--d": ".08s" } as React.CSSProperties}>Minimums and lead times</span></span>
            </h2>

            <div className="tape-stage">
              <div className="flag up f1" style={{ "--x": "26px", "--n": 0 } as React.CSSProperties}>
                <div className="flag-card"><b>{site.minOrder}</b><span>pieces minimum per style</span></div>
              </div>
              <div className="flag down f2" style={{ "--x": "17.9%", "--n": 1 } as React.CSSProperties}>
                <div className="flag-card"><b>{site.sampleDays} days</b><span>to a first sample after tech pack approval</span></div>
              </div>
              <div className="flag up f3" style={{ "--x": "67.9%", "--n": 2 } as React.CSSProperties}>
                <div className="flag-card"><b>{site.leadWeeks} weeks</b><span>for bulk production after sample approval</span></div>
              </div>

              <div className="tape" role="img" aria-label={`A measuring tape counting weeks from zero to eight. The first sample arrives at day ${site.sampleDays}. Bulk production takes ${site.leadWeeks} weeks after sample approval.`}>
                <span className="tape-tab" />
                <span className="tape-band" />
                <span className="tape-band soft" />
                <span className="tape-ticks" />
                <span className="tape-weeks" />
                <ol className="tape-nums" aria-hidden="true">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((w) => <li key={w} style={{ left: `${w * 12.5}%` }}>{w}</li>)}
                </ol>
                <span className="tape-unit" aria-hidden="true">weeks</span>
              </div>
            </div>

            <div className="terms">
              <div className="term"><b>{site.minOrder}</b><span>pieces minimum per style</span></div>
              <div className="term"><b>{site.sampleDays} days</b><span>to a first sample after tech pack approval</span></div>
              <div className="term"><b>{site.leadWeeks} weeks</b><span>for bulk production after sample approval</span></div>
            </div>
          </Reveal>
        </section>

        <section id="quote" className="screen dark quote-sec" aria-labelledby="quote-h">
          <Reveal className="wrap">
            <div className="rv-i" style={{ "--d": ".1s" } as React.CSSProperties}>
              <QuoteForm business="clothing" email={site.email} minOrder={site.minOrder} sampleDays={site.sampleDays}>
                <div className="quote-head">
                  <p className="eyebrow">Request a quote</p>
                  <h2 id="quote-h">Tell us what you need made.</h2>
                  <p className="lede">Four quick questions. A person reads every request and replies by email.</p>
                </div>
              </QuoteForm>
            </div>
          </Reveal>
        </section>
        <section id="faq" className="screen" aria-labelledby="faq-h">
          <Reveal className="wrap">
            <div className="rv-i" style={{ "--d": ".1s" } as React.CSSProperties}>
              <Faq items={faqs({ minOrder: site.minOrder, sampleDays: site.sampleDays, leadWeeks: site.leadWeeks })} email={site.email} />
            </div>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs({ minOrder: site.minOrder, sampleDays: site.sampleDays, leadWeeks: site.leadWeeks }).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }) }} />
    </>
  );
}
