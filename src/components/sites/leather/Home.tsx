import { to, type Business } from "@/config/businesses";
import type { SiteProduct } from "@/lib/catalog";
import type { Facts } from "@/lib/settings";
import type { PageContent } from "@/lib/seo/site-types";
import Range from "./Range";
import Bench, { type Finish } from "./Bench";
import ProductWall from "./ProductWall";
import Stages from "./Stages";
import Terms from "./Terms";
import Quote from "./Quote";
import Questions from "./Questions";
import { Head } from "./parts";

/** Every finish named on a leather product, with the products that offer it. */
function finishesOf(products: SiteProduct[]): Finish[] {
  const all = new Map<string, Finish>();
  for (const p of products)
    for (const name of p.finishes) {
      const f = all.get(name.toLowerCase()) ?? { name, on: [] };
      f.on.push({ name: p.name, href: to("leather", `/products/${p.id}`) });
      all.set(name.toLowerCase(), f);
    }
  return [...all.values()];
}

/** Everything on the leather home page below the opening screen. */
export default function LeatherHome({ b, facts, content }: { b: Business & { products: SiteProduct[] }; facts: Facts; content: PageContent }) {
  const finishes = finishesOf(b.products);
  return (
    <>
      <Range categories={b.categories} blurbs={content.blurbs} title="What we make" lede="Wallets, belts and jackets, made to your design and under your label." />
      {finishes.length > 0 && (
        <section className="ls-sec ls-char" aria-labelledby="fin-h">
          <div className="wrap">
            <Head id="fin-h" title="Leather and finishing">Choose a colour and a finish. Move the lamp across the leather to see it.</Head>
            <Bench finishes={finishes} quoteHref="#quote" />
          </div>
        </section>
      )}
      <section className="ls-sec" aria-labelledby="pop-h">
        <div className="wrap">
          <Head id="pop-h" title="Products">Each one is made to order. Open a product to see what you can specify.</Head>
          <ProductWall products={b.products} facts={facts} tabs={b.categories} />
        </div>
      </section>
      <Stages steps={b.process} />
      <Terms facts={facts} />
      <Quote facts={facts} />
      <Questions facts={facts} items={content.faqs} />
    </>
  );
}
