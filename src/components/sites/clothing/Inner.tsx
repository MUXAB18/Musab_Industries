import Link from "next/link";
import { GROUP_NAME, to, type Business, type Category } from "@/config/businesses";
import { QuoteBlock, Crumbs } from "../Blocks";
import { clothingGarments, type SiteProduct } from "@/lib/catalog";
import type { Facts } from "@/lib/settings";
import Journey from "../kit/Journey";
import In from "../kit/In";
import ClothingPageHero from "./PageHero";
import ProductWall from "./ProductWall";
import ProductStage from "./ProductStage";
import { STAGES } from "./drawings";
import { Arrow, CtaBand, Head, hungFor } from "./parts";

type Shop = Business & { products: SiteProduct[] };
const quote = () => to("clothing", "/quote");

/** The shared quote form, arriving from both sides with the order sheet swinging on its pin. */
export function Quote(props: Omit<React.ComponentProps<typeof QuoteBlock>, "slug">) {
  return <In className="cs-quote"><QuoteBlock slug="clothing" {...props} /></In>;
}

export async function CategoryView({ b, c, facts }: { b: Shop; c: Category; facts: Facts }) {
  const garments = await clothingGarments();
  const path = `/products/category/${c.id}`;
  return (
    <div className="cs">
      <ClothingPageHero title={c.label} lede={c.blurb} rail={hungFor(c.id, garments)}>
        <ul className="cs-chips" aria-label={`${c.label} garments`}>{c.sub.map((s) => <li key={s}>{s}</li>)}</ul>
        <Crumbs slug="clothing" path={`/clothing${path}`} items={[["Home", "/"], ["Products", "/products"], [c.label, path]]} />
      </ClothingPageHero>
      <section className="cs-sec" aria-label={`${c.label} products`}><div className="wrap"><ProductWall facts={facts} garments={garments} products={b.products.filter((p) => p.category === c.id)} /></div></section>
      <Quote facts={facts} category={c.label} heading={`Get a quote for ${c.label.toLowerCase()}.`} />
    </div>
  );
}

export async function ProductView({ b, c, p, facts, price, copy }: { b: Shop; c: Category; p: SiteProduct; facts: Facts; price: string; copy: { h?: string; p: string }[] }) {
  const garments = await clothingGarments();
  const garment = garments.find((g) => g.id === p.id);
  const more = b.products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 3);
  const spec: [string, React.ReactNode][] = [
    ["Material", [p.material, p.weight].filter((x, i) => x && (i === 0 || !p.material.includes(x))).join(", ")],
    ["Minimum order", `${p.moq || facts.moq} pieces`],
    ["Price range", price],
    ["Options", p.options],
    ["Finishing", p.finishes.length > 0 && <ul className="cs-chips">{p.finishes.map((f) => <li key={f}>{f}</li>)}</ul>],
    ["First sample", `about ${facts.sampleDays} days after approval of the brief`],
  ];
  return (
    <div className="cs">
      <section className="cs-product dark">
        <div className="wrap">
          <Crumbs slug="clothing" path={`/clothing/products/${p.id}`} items={[["Home", "/"], ["Products", "/products"], [c.label, `/products/category/${c.id}`], [p.name, `/products/${p.id}`]]} />
          <div className="cs-product-in">
            {/* keyed so that moving to another garment starts it again from its own colour and front view */}
            {garment ? <ProductStage key={garment.id} garment={garment} /> : <div />}
            <div className="cs-product-text">
              <h1>{p.name}</h1>
              <p className="cs-lede">{p.tagline}</p>
              <dl className="cs-spec">
                {spec.filter(([, v]) => v).map(([k, v], i) => <div key={k} style={{ "--i": i } as React.CSSProperties}><dt>{k}</dt><dd>{v}</dd></div>)}
              </dl>
              <div className="cs-actions"><a href="#quote" className="cs-pill solid">Request a quote <Arrow /></a><Link href={to("clothing", "/process")} className="cs-pill">How we work</Link></div>
            </div>
          </div>
          {copy.length > 0 && <div className="prose cs-copy">{copy.map((x, i) => <div key={i}>{x.h && <h2>{x.h}</h2>}<p>{x.p}</p></div>)}</div>}
        </div>
      </section>
      {more.length > 0 && (
        <section className="cs-sec" aria-labelledby="more-h">
          <div className="wrap"><Head id="more-h" title={`More ${c.label.toLowerCase()}`} /><ProductWall facts={facts} garments={garments} products={more} /></div>
        </section>
      )}
      <Quote facts={facts} category={c.label} details={`Product: ${p.name}. `} heading={`Get a quote for this ${p.name.toLowerCase()}.`} />
    </div>
  );
}

export async function ProcessView({ steps, facts }: { steps: { title: string; text: string }[]; facts: Facts }) {
  const garments = await clothingGarments();
  return (
    <div className="cs">
      <ClothingPageHero title="From your brief to shipped cartons" lede={`A sample about ${facts.sampleDays} days after the brief is agreed. Bulk production ${facts.leadWeeks} weeks after you approve it.`} rail={hungFor("uniforms", garments)} />
      <section className="cs-sec" aria-label="Stages of an order"><div className="wrap"><Journey p="cs" steps={steps} stages={STAGES} /></div></section>
      <section className="cs-terms dark" aria-label="Order terms">
        <In as="ul" className="wrap">
          {[[`${facts.moq}`, "pieces minimum per style"], [`${facts.sampleDays} days`, "to a first sample"], [`${facts.leadWeeks} weeks`, "bulk production after approval"]].map(([big, text], i) => <li key={text} style={{ "--i": i } as React.CSSProperties}><b>{big}</b><span>{text}</span></li>)}
        </In>
      </section>
      <CtaBand text="Start with your brief." href={quote()} label="Start with a quote request" />
    </div>
  );
}

export async function ContactView({ facts }: { facts: Facts }) {
  const garments = await clothingGarments();
  const wa = facts.whatsapp.replace(/\D/g, "");
  const row = (title: string, text: string, action: string) => <><b>{title}</b><span>{text}</span><small>{action}</small><i aria-hidden="true"><Arrow /></i></>;
  return (
    <div className="cs">
      <ClothingPageHero title="Talk to us" lede="For pricing, the quote form gets you the fastest useful answer." rail={hungFor("streetwear", garments)} />
      <section className="cs-sec" aria-label="Ways to reach us">
        <ul className="wrap cs-rows">
          <In as="li"><a href={`mailto:${facts.email}`}>{row("Email", facts.email, "Write to us")}</a></In>
          {wa && <In as="li" style={{ "--i": 1 } as React.CSSProperties}><a href={`https://wa.me/${wa}`} rel="noopener">{row("WhatsApp", facts.whatsapp, "Start a chat")}</a></In>}
          <In as="li" style={{ "--i": 2 } as React.CSSProperties}><Link href={quote()}>{row("Quote request", "Product, quantity and target price in four steps.", "Open the form")}</Link></In>
          <In as="li" style={{ "--i": 3 } as React.CSSProperties}><div><b>{GROUP_NAME}</b><span>Sialkot, Pakistan. {facts.hours} (Pakistan time).</span></div></In>
        </ul>
      </section>
    </div>
  );
}
