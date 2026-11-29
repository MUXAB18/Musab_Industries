import Link from "next/link";
import { to, type Category } from "@/config/businesses";
import type { SiteProduct } from "@/lib/catalog";
import type { Facts } from "@/lib/settings";
import { productMoq } from "@/lib/site-page";
import Shelf from "../kit/Shelf";
import Art from "./Art";
import { Arrow } from "./parts";

export default function ProductWall({ products, facts, tabs }: { products: SiteProduct[]; facts: Facts; tabs?: Category[] }) {
  return (
    <Shelf
      p="ss"
      tabs={tabs?.filter((c) => products.some((p) => p.category === c.id)).map((c) => ({ id: c.id, label: c.label }))}
      ask={{ href: to("surgical", "/quote"), title: "Need another pattern?", text: "Send a catalogue number, drawing or sample." }}
      items={products.map((p) => ({
        id: p.id,
        group: p.category,
        node: (
          <Link href={to("surgical", `/products/${p.id}`)} className="ss-card">
            <Art product={p} />
            <span className="ss-card-text">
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
