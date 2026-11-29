import Link from "next/link";
import { businesses, to } from "@/config/businesses";
import { clothingGarments, getProducts } from "@/lib/catalog";
import { getFacts } from "@/lib/settings";
import ProductWall from "./ProductWall";
import { Arrow, Head } from "./parts";

export default async function HomeProducts() {
  const [products, garments, facts] = await Promise.all([getProducts("clothing"), clothingGarments(), getFacts("clothing")]);
  return (
    <section id="products" className="cs cs-sec" aria-labelledby="prod-h">
      <div className="wrap">
        <Head id="prod-h" title="Products" side={<Link className="cs-pill" href={to("clothing", "/products")}>All products <Arrow /></Link>}>
          Open a garment to turn it, try colours and see its fabric and decoration options.
        </Head>
        <ProductWall products={products} garments={garments} facts={facts} tabs={businesses.clothing.categories} first={7} />
      </div>
    </section>
  );
}
