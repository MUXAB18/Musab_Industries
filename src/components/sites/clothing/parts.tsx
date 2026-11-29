import GarmentImage, { type Garment } from "@/components/GarmentImage";
import { Arrow, CtaBand as Band, Head as Heading } from "../kit/parts";

export { Arrow };
export const Head = (props: Omit<React.ComponentProps<typeof Heading>, "p">) => <Heading p="cs" {...props} />;
export const CtaBand = (props: Omit<React.ComponentProps<typeof Band>, "p">) => <Band p="cs" {...props} />;

// The three garments hung for each line, each in one of its own colours.
const HUNG: Record<string, [id: string, colour: number][]> = {
  streetwear: [["tee", 2], ["hoodie", 0], ["denim", 0]],
  uniforms: [["blazer", 0], ["scrubs", 0], ["industrial", 0]],
  sportswear: [["jersey", 1], ["team", 2], ["track", 0]],
};

/** The garments to hang for a line: the chosen three where the catalogue still has them, otherwise its first ones. */
export function hungFor(category: string, garments: Garment[]) {
  const chosen = (HUNG[category] ?? []).flatMap(([id, c]) => garments.filter((g) => g.id === id && g.category === category).map((g) => ({ g, color: g.colors?.[c] })));
  if (chosen.length === 3) return chosen;
  const rest = garments.filter((g) => g.category === category && !g.drawn && !chosen.some((x) => x.g.id === g.id)).map((g) => ({ g, color: g.colors?.[0] }));
  return [...chosen, ...rest].slice(0, 3);
}

/** A clothes rail with garments on hooks. Decoration only. */
export function Rail({ items }: { items: ReturnType<typeof hungFor> }) {
  return (
    <div className="cs-rail" aria-hidden="true">
      <span className="cs-bar" />
      <div className={`cs-hung n${items.length}`}>
        {items.map(({ g, color }, n) => (
          <span key={g.id} className="cs-hang" style={{ "--n": n } as React.CSSProperties}>
            <span className="cs-swing">
              <i className="cs-hook" />
              <span className="cs-garment"><GarmentImage p={g} view="front" color={color} /></span>
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
