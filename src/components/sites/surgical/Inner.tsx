import Link from "next/link";
import { GROUP_NAME, to, type Business, type Category } from "@/config/businesses";
import type { SiteProduct } from "@/lib/catalog";
import type { Facts } from "@/lib/settings";
import type { SitePost } from "@/lib/seo/blog";
import { Crumbs } from "../Blocks";
import { photo } from "../ProductArt";
import { INSTRUMENTS } from "../surgical-options";
import Journey from "../kit/Journey";
import Draw from "../kit/Draw";
import In from "../kit/In";
import SurgicalPageHero from "./PageHero";
import ProductWall from "./ProductWall";
import Art from "./Art";
import Lens from "./Lens";
import Range from "./Range";
import Terms from "./Terms";
import Quote from "./Quote";
import { MARKET_NOTE } from "./Questions";
import { DRAWINGS, STAGES } from "./drawings";
import { Arrow, CtaBand, Head } from "./parts";

type Shop = Business & { products: SiteProduct[] };
const quote = () => to("surgical", "/quote");
const picture = (id: string) => INSTRUMENTS.find((s) => s.id === id)?.image;
const photoOf = (categoryId: string) => INSTRUMENTS.find((s) => s.categoryId === categoryId)?.image;
const Patterns = ({ c }: { c: Category }) => <ul className="ss-chips" aria-label={`${c.label} patterns`}>{c.sub.map((s) => <li key={s}>{s}</li>)}</ul>;

export function ProductsPage({ b, facts }: { b: Shop; facts: Facts }) {
  return (
    <>
      <SurgicalPageHero title={`${b.trade} made to order`} lede={`${b.products.length} products. Minimum ${facts.moq} pieces unless stated otherwise.`} word="Instruments" photo={picture("holder")} />
      {b.categories.map((c, i) => (
        <section key={c.id} className={`ss-sec ${i % 2 ? "ss-deep" : ""}`} aria-labelledby={`c-${c.id}`}>
          <div className="wrap">
            <In className="ss-head">
              <div>
                <h2 id={`c-${c.id}`} className="ss-h"><span><Link href={to("surgical", `/products/category/${c.id}`)}>{c.label}</Link></span></h2>
                <p className="ss-lede">{c.blurb}</p>
              </div>
              <Link className="ss-pill" href={to("surgical", `/products/category/${c.id}`)}>View range <Arrow /></Link>
            </In>
            <ProductWall facts={facts} products={b.products.filter((p) => p.category === c.id)} />
          </div>
        </section>
      ))}
      <CtaBand text="Tell us what you need made." href={quote()} label="Request a quote" />
    </>
  );
}

export function CategoryView({ b, c, facts }: { b: Shop; c: Category; facts: Facts }) {
  const path = `/products/category/${c.id}`;
  return (
    <>
      <SurgicalPageHero title={c.label} lede={c.blurb} word={c.id} photo={photoOf(c.id)}>
        <Patterns c={c} />
        <Crumbs slug="surgical" path={`/surgical${path}`} items={[["Home", "/"], ["Products", "/products"], [c.label, path]]} />
      </SurgicalPageHero>
      <section className="ss-sec" aria-label={`${c.label} products`}><div className="wrap"><ProductWall facts={facts} products={b.products.filter((p) => p.category === c.id)} /></div></section>
      <Quote facts={facts} category={c.label} heading={`Get a quote for ${c.label.toLowerCase()}.`} />
    </>
  );
}

export function ProductView({ b, c, p, facts, price, copy }: { b: Shop; c: Category; p: SiteProduct; facts: Facts; price: string; copy: { h?: string; p: string }[] }) {
  const more = b.products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 3);
  const src = photo("surgical", p);
  const spec: [string, React.ReactNode][] = [
    ["Material", [p.material, p.weight].filter(Boolean).join(", ")],
    ["Minimum order", `${p.moq || facts.moq} pieces`],
    ["Price range", price],
    ["Options", p.options],
    ["Finishing", p.finishes.length > 0 && <ul className="ss-chips">{p.finishes.map((f) => <li key={f}>{f}</li>)}</ul>],
    ["First sample", `about ${facts.sampleDays} days after approval of the brief`],
  ];
  return (
    <>
      <section className="ss-product">
        <div className="wrap">
          <Crumbs slug="surgical" path={`/surgical/products/${p.id}`} items={[["Home", "/"], ["Products", "/products"], [c.label, `/products/category/${c.id}`], [p.name, `/products/${p.id}`]]} />
          <div className="ss-product-in">
            <div className="ss-product-art">
              {src ? <><Lens src={src} alt={p.name} /><p>Move over the picture to look closer</p></> : <Art product={p} />}
            </div>
            <div className="ss-product-text">
              <h1>{p.name}</h1>
              <p className="ss-lede">{p.tagline}</p>
              <dl className="ss-spec">
                {spec.filter(([, v]) => v).map(([k, v], i) => <div key={k} style={{ "--i": i } as React.CSSProperties}><dt>{k}</dt><dd>{v}</dd></div>)}
              </dl>
              <div className="ss-actions"><a href="#quote" className="ss-pill solid">Request a quote <Arrow /></a><Link href={to("surgical", "/process")} className="ss-pill">How we work</Link></div>
            </div>
          </div>
          {copy.length > 0 && <div className="prose ss-copy">{copy.map((x, i) => <div key={i}>{x.h && <h2>{x.h}</h2>}<p>{x.p}</p></div>)}</div>}
        </div>
      </section>
      {more.length > 0 && (
        <section className="ss-sec ss-deep" aria-labelledby="more-h">
          <div className="wrap"><Head id="more-h" title={`More ${c.label.toLowerCase()}`} /><ProductWall facts={facts} products={more} /></div>
        </section>
      )}
      <Quote facts={facts} category={c.label} details={`Product: ${p.name}. `} heading={`Get a quote for this ${p.name.toLowerCase()}.`} />
    </>
  );
}

export function ProcessView({ steps, facts }: { steps: { title: string; text: string }[]; facts: Facts }) {
  return (
    <>
      <SurgicalPageHero title="From your brief to shipped cartons" lede={`A sample about ${facts.sampleDays} days after the brief is agreed. Bulk production ${facts.leadWeeks} weeks after you approve it.`} word="Process" />
      <section className="ss-sec" aria-label="Stages of an order"><div className="wrap"><Journey p="ss" steps={steps} stages={STAGES} /></div></section>
      <Terms facts={facts} />
      <CtaBand text="Start with your specification." href={quote()} label="Start with a quote request" />
    </>
  );
}

const STORY = [
  "We make private label stainless steel instruments in Sialkot, Pakistan, for distributors, brands and buyers in Europe.",
  "You bring a pattern name, a drawing or a reference piece. We agree the steel grade, finish and marking with you, make a sample for your approval, and only then start the bulk run. Every piece is measured against that approved sample.",
];
const MADE = ["dissecting-scissors", "bandage-scissors", "tissue-forceps", "needle-holder", "scalpel-handle", "retractor"];

const PRINCIPLES = [
  ["Samples before bulk", "Nothing goes into a bulk run until you have approved a sample."],
  ["One approved standard", "The approved sample is the reference every piece is measured against."],
  ["A person on every request", "Each quote request is read by a person and answered by email."],
];

export function AboutView({ b, facts, blurbs, photos }: { b: Shop; facts: Facts; blurbs?: Record<string, string>; photos: { src: string; alt: string }[] }) {
  return (
    <>
      <SurgicalPageHero title="Made in Sialkot, checked against one standard" lede={`${b.name}, part of ${GROUP_NAME}, makes ${b.madeWhat}.`} word="Sialkot" photo={picture("tweezers")} />
      <section className="ss-sec" aria-labelledby="who-h">
        <div className="wrap">
          <Head id="who-h" title="Who we are" />
          <div className="ss-story">{STORY.map((t) => <In key={t}><p>{t}</p></In>)}</div>
          <ul className="ss-stats" aria-label="Order terms">
            <In as="li"><b>{facts.moq}</b><span>pieces minimum per pattern</span></In>
            <In as="li"><b>{facts.sampleDays} days</b><span>to your first sample, once the brief is agreed</span></In>
            <In as="li"><b>{facts.leadWeeks} weeks</b><span>for bulk production after you approve the sample</span></In>
          </ul>
        </div>
      </section>
      <section className="ss-sec ss-white" aria-label="How we work">
        <ul className="wrap ss-rules">
          {PRINCIPLES.map(([title, text]) => <In as="li" key={title}><h2>{title}</h2><p>{text}</p></In>)}
        </ul>
        <In className="wrap"><p className="ss-note">{MARKET_NOTE}</p></In>
        {photos.length > 0 && <ul className="wrap ss-photos">{photos.map((f) => <In as="li" key={f.src}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={f.src} alt={f.alt} loading="lazy" /></In>)}</ul>}
      </section>
      <section className="ss-sec" aria-labelledby="made-h">
        <div className="wrap">
          <Head id="made-h" title="A few things we make">Each one can be made to your steel grade, finish and marking.</Head>
          <ul className="ss-made">
            {MADE.map((id) => b.products.find((x) => x.id === id)).filter((x): x is SiteProduct => !!x).map((p, i) => (
              <In as="li" key={p.id} style={{ "--i": i % 6 } as React.CSSProperties}><Link href={to("surgical", `/products/${p.id}`)}><Art product={p} /><b>{p.name}</b></Link></In>
            ))}
          </ul>
        </div>
      </section>
      <Range categories={b.categories} blurbs={blurbs} title="What we make" />
      <CtaBand text="Tell us what you need made." href={quote()} label="Request a quote" />
    </>
  );
}

export function BlogView({ posts }: { posts: SitePost[] }) {
  return (
    <>
      <SurgicalPageHero title="Buyer guides" word="Guides" />
      <section className="ss-sec" aria-label="All guides">
        <div className="wrap">
          {posts.length === 0 ? (
            <In className="ss-empty">
              <Draw p="ss" art={DRAWINGS.tweezers} />
              <p>The first guides are on their way. In the meantime, <Link className="link-draw" href={quote()}>tell us what you need</Link>.</p>
              <Link className="ss-pill" href={to("surgical", "/products")}>See the products <Arrow /></Link>
            </In>
          ) : (
            <ul className="ss-rows">
              {posts.map((p, i) => (
                <In as="li" key={p.slug} style={{ "--i": i % 6 } as React.CSSProperties}>
                  <Link href={to("surgical", `/blog/${p.slug}`)}><b>{p.title}</b><span>{p.excerpt}</span><small>{p.minutes} min read</small><i aria-hidden="true"><Arrow /></i></Link>
                </In>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}

export function ContactView({ facts }: { facts: Facts }) {
  const wa = facts.whatsapp.replace(/\D/g, "");
  const row = (title: string, text: string, action: string) => <><b>{title}</b><span>{text}</span><small>{action}</small><i aria-hidden="true"><Arrow /></i></>;
  return (
    <>
      <SurgicalPageHero title="Talk to us" lede="For pricing, the quote form gets you the fastest useful answer." word="Contact" photo={picture("scissors")} />
      <section className="ss-sec" aria-label="Ways to reach us">
        <ul className="wrap ss-rows">
          <In as="li"><a href={`mailto:${facts.email}`}>{row("Email", facts.email, "Write to us")}</a></In>
          {wa && <In as="li" style={{ "--i": 1 } as React.CSSProperties}><a href={`https://wa.me/${wa}`} rel="noopener">{row("WhatsApp", facts.whatsapp, "Start a chat")}</a></In>}
          <In as="li" style={{ "--i": 2 } as React.CSSProperties}><Link href={quote()}>{row("Quote request", "Product, quantity and target price in four steps.", "Open the form")}</Link></In>
          <In as="li" style={{ "--i": 3 } as React.CSSProperties}><div><b>{GROUP_NAME}</b><span>Sialkot, Pakistan. {facts.hours} (Pakistan time).</span></div></In>
        </ul>
      </section>
    </>
  );
}
