/* eslint-disable @next/next/no-img-element */
/** The leather door in the leather site's world: stone word behind, jacket in front, rock below. */
export default function LeatherScene() {
  return (
    <span className="door-art door-scene">
      <svg className="door-word" viewBox="0 0 300 86" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern id="door-stone" patternUnits="userSpaceOnUse" width="300" height="86"><image href="/hero/stone.webp" width="300" height="86" preserveAspectRatio="none" /></pattern>
          <linearGradient id="door-fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="86"><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset=".55" stopColor="#fff" stopOpacity=".12" /><stop offset="1" stopColor="#000" stopOpacity=".3" /></linearGradient>
        </defs>
        {["url(#door-stone)", "url(#door-fade)"].map((fill) => <text key={fill} x="0" y="86" fontSize="99" textLength="300" lengthAdjust="spacingAndGlyphs" fill={fill}>LEATHER</text>)}
      </svg>
      <img className="door-rock" src="/hero/rock.webp" width={1302} height={144} alt="" />
      <img className="door-stone s1" src="/hero/stone-1.webp" alt="" />
      <img className="door-stone s2" src="/hero/stone-3.webp" alt="" />
      <img className="door-jacket" src="/hero/jacket.webp" width={996} height={980} alt="Black leather biker jacket" fetchPriority="high" />
    </span>
  );
}
