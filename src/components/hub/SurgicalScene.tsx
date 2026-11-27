/* eslint-disable @next/next/no-img-element */
const Word = () => <svg viewBox="0 0 300 86" preserveAspectRatio="none"><text x="0" y="86" fontSize="99" textLength="300" lengthAdjust="spacingAndGlyphs">SURGICAL</text></svg>;

/** The surgical door, cut on the same slant as its website: sky, an ocean wedge, the instrument across both. */
export default function SurgicalScene() {
  return (
    <span className="door-art door-surg">
      {/* two matching layers, so the word turns from ocean to sky exactly where the wedge begins */}
      <span className="surg-layer" aria-hidden="true"><Word /></span>
      <span className="surg-layer over" aria-hidden="true"><Word /></span>
      <img className="surg-main" src="/surgical/scissors.webp?v=2" width={1485} height={965} alt="Surgical scissors marked with the Musab logo" fetchPriority="high" />
    </span>
  );
}
