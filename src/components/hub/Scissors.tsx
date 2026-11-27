/** Surgical scissors, drawn in code until real instrument photography exists. */
function Half() {
  return (
    <>
      {/* finger ring and shank */}
      <path d="M-11 6C-9 62-24 96-31 150L-15 156C-2 112 13 70 14 8Z" fill="url(#steel)" stroke="#273038" strokeWidth="1.5" />
      <ellipse cx="-27" cy="194" rx="33" ry="43" fill="none" stroke="#273038" strokeWidth="19" />
      <ellipse cx="-27" cy="194" rx="33" ry="43" fill="none" stroke="url(#steel)" strokeWidth="16" />
      <ellipse cx="-29" cy="192" rx="34" ry="44" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.6" strokeDasharray="70 200" strokeDashoffset="-95" />
      {/* blade */}
      <path d="M-16 14C-19-70-13-182 0-262C3-268 8-266 9-259C17-176 20-78 17 14Q0 26-16 14Z" fill="url(#steel)" stroke="#273038" strokeWidth="1.5" />
      <path d="M2-250C8-170 9-84 6-16" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M-8-196C-11-134-11-82-10-34" fill="none" stroke="#56646e" strokeOpacity=".55" strokeWidth="1.4" strokeLinecap="round" />
    </>
  );
}

export default function Scissors() {
  return (
    <svg viewBox="-190 -300 380 590" role="img" aria-label="Surgical scissors">
      <defs>
        <linearGradient id="steel" x1="-34" y1="0" x2="26" y2="0" gradientUnits="userSpaceOnUse" spreadMethod="reflect">
          <stop offset="0" stopColor="#4a5761" /><stop offset=".28" stopColor="#e6ecef" /><stop offset=".55" stopColor="#73828d" /><stop offset=".8" stopColor="#c6d0d7" /><stop offset="1" stopColor="#4f5d67" />
        </linearGradient>
        <radialGradient id="screw" cx=".36" cy=".32" r=".75"><stop offset="0" stopColor="#fff" /><stop offset=".55" stopColor="#a9b5bd" /><stop offset="1" stopColor="#4d5961" /></radialGradient>
      </defs>
      <g transform="rotate(24)">
        <g transform="scale(-1 1) rotate(13)"><Half /></g>
        <g transform="rotate(13)"><Half /></g>
        <circle r="12" fill="url(#screw)" stroke="#273038" strokeWidth="1.5" />
        <path d="M-6.5 3.5L6.5-3.5" stroke="#273038" strokeWidth="2.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}
