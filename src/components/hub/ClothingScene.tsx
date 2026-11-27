/* eslint-disable @next/next/no-img-element */
/** The clothing door: knit lettering behind, the shirt standing on a plinth, loose fabric swatches around it. */
export default function ClothingScene() {
  return (
    <span className="door-art door-cloth">
      <svg className="door-cloth-word" viewBox="0 0 300 86" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern id="door-knit" patternUnits="userSpaceOnUse" width="100" height="62"><rect width="100" height="62" fill="#f3ede0" /><image href="/fabrics/t-jersey.webp" width="100" height="62" preserveAspectRatio="none" opacity=".34" /></pattern>
          <linearGradient id="door-knit-fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="86"><stop offset="0" stopColor="#fff" stopOpacity=".6" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#0a1b36" stopOpacity=".45" /></linearGradient>
        </defs>
        {["url(#door-knit)", "url(#door-knit-fade)"].map((fill) => <text key={fill} x="0" y="86" fontSize="99" textLength="300" lengthAdjust="spacingAndGlyphs" fill={fill}>CLOTHING</text>)}
      </svg>
      <span className="door-plinth" aria-hidden="true"><i /><i /><i /></span>
      {["twill", "denim", "jersey"].map((f) => <span key={f} className={`door-swatch ${f}`} style={{ backgroundImage: `url(/fabrics/t-${f}.webp)` }} aria-hidden="true" />)}
      <img src="/shirt.webp" width={978} height={1120} alt="White polo shirt with navy trim" fetchPriority="high" />
    </span>
  );
}
