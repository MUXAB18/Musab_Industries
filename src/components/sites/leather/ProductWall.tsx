import Link from "next/link";
import { to, type Category } from "@/config/businesses";
import type { SiteProduct } from "@/lib/catalog";
import type { Facts } from "@/lib/settings";
import { productMoq } from "@/lib/site-page";
import LeatherArt from "./LeatherArt";
import Shelf from "../kit/Shelf";
import { Arrow } from "./parts";

export default function ProductWall({ products, facts, tabs }: { products: SiteProduct[]; facts: Facts; tabs?: Category[] }) {
  return (
    <Shelf
      p="ls"
      tabs={tabs?.filter((c) => products.some((p) => p.category === c.id)).map((c) => ({ id: c.id, label: c.label }))}
      ask={{ href: to("leather", "/quote"), title: "Something else in mind?", text: "Send a sketch, a reference piece or a tech pack." }}
      items={products.map((p) => ({
        id: p.id,
        group: p.category,
        node: (
          <Link href={to("leather", `/products/${p.id}`)} className="ls-card">
            <LeatherArt product={p} />
            <span className="ls-card-text">
              <b>{p.name}</b>
              <span>{p.tagline}</span>
              <small>Minimum {productMoq(facts, p)} pieces <i aria-hidden="true"><Arrow /></i></small>
            </span>
          </Link>
        ),
      }))}
    />
  );
}
