import { Arrow, CtaBand as Band, Head as Heading } from "../kit/parts";

export { Arrow };
export const Head = (props: Omit<React.ComponentProps<typeof Heading>, "p">) => <Heading p="ls" {...props} />;
export const CtaBand = (props: Omit<React.ComponentProps<typeof Band>, "p">) => <Band p="ls" {...props} />;

/** A word cut from stone, stretched to its box, as on the opening screen. Decoration only. */
export function StoneWord({ word, id, className = "" }: { word: string; id: string; className?: string }) {
  const fill = `ls-stone-${id}`, fade = `ls-fade-${id}`;
  return (
    <svg className={`ls-word ${className}`} viewBox="0 0 300 86" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id={fill} patternUnits="userSpaceOnUse" width="300" height="86"><image href="/hero/stone.webp" width="300" height="86" preserveAspectRatio="none" /></pattern>
        <linearGradient id={fade} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="86"><stop offset="0" stopColor="#fff" stopOpacity=".34" /><stop offset=".5" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".72" /></linearGradient>
      </defs>
      {[`url(#${fill})`, `url(#${fade})`].map((f) => <text key={f} x="0" y="86" fontSize="99" textLength="300" lengthAdjust="spacingAndGlyphs" fill={f}>{word.toUpperCase()}</text>)}
    </svg>
  );
}
