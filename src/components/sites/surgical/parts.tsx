import { Arrow, CtaBand as Band, Head as Heading } from "../kit/parts";

export { Arrow };
export const Head = (props: Omit<React.ComponentProps<typeof Heading>, "p">) => <Heading p="ss" {...props} />;
export const CtaBand = (props: Omit<React.ComponentProps<typeof Band>, "p">) => <Band p="ss" {...props} />;

/** A large faint word behind an instrument, stretched to its box, as on the opening screen. Decoration only. */
export function Ghost({ word }: { word: string }) {
  return (
    <svg className="ss-word" viewBox="0 0 300 86" preserveAspectRatio="none" aria-hidden="true">
      <text x="0" y="86" fontSize="118" textLength="300" lengthAdjust="spacingAndGlyphs">{word.toUpperCase()}</text>
    </svg>
  );
}
