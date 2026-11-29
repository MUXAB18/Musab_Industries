/** Line drawings of leather goods on a 160 x 160 grid: solid outlines, then stitch lines. */
import type { Drawing } from "../kit/Draw";

const wallet: Drawing = {
  line: ["M30 44h100a8 8 0 018 8v58a8 8 0 01-8 8H30a8 8 0 01-8-8V52a8 8 0 018-8z", "M80 44v74", "M30 68h42M30 82h42M30 96h42", "M88 76h42M88 92h42"],
  stitch: ["M31 51h42M87 51h42M31 111h42M87 111h42"],
};
const belt: Drawing = {
  line: ["M26 62h32a4 4 0 014 4v30a4 4 0 01-4 4H26a4 4 0 01-4-4V66a4 4 0 014-4z", "M22 81h32", "M62 70h74l16 11-16 11H62", "M74 66h12v30H74z", "M102 81h.1M116 81h.1M130 81h.1"],
  stitch: ["M90 75h44M90 87h44"],
};
const jacket: Drawing = {
  line: ["M60 24L30 38 18 94l18 5 8-30v70h72V69l8 30 18-5-12-56-30-14-20 22z", "M80 46v93", "M54 102l16-7M106 102l-16-7"],
  stitch: ["M50 44v88M110 44v88"],
};

export const DRAWINGS: Record<string, Drawing> = {
  wallets: wallet, belts: belt, jackets: jacket,
  "bifold-wallet": wallet,
  "card-holder": {
    line: ["M48 44h64a8 8 0 018 8v74a8 8 0 01-8 8H48a8 8 0 01-8-8V52a8 8 0 018-8z", "M54 44V30a4 4 0 014-4h44a4 4 0 014 4v14", "M40 74c22 9 58 9 80 0", "M40 96c22 9 58 9 80 0", "M62 36h22"],
    stitch: ["M48 52v72M112 52v72M54 126h52"],
  },
  "long-wallet": {
    line: ["M18 48h124a8 8 0 018 8v50a8 8 0 01-8 8H18a8 8 0 01-8-8V56a8 8 0 018-8z", "M10 60c42 28 98 28 140 0", "M85 81a5 5 0 11-10 0 5 5 0 0110 0z"],
    stitch: ["M18 106h124M20 55h120"],
  },
  "dress-belt": belt,
  "casual-belt": {
    line: ["M24 54h28c9 0 14 5 14 14v26c0 9-5 14-14 14H24c-9 0-14-5-14-14V68c0-9 5-14 14-14z", "M26 66h24v30H26z", "M18 81h36", "M66 64h68c12 0 18 7 18 17s-6 17-18 17H66", "M98 81h.1M114 81h.1M130 81h.1"],
    stitch: ["M72 71h62M72 91h62"],
  },
  "biker-jacket": {
    line: ["M60 24L30 38 18 94l18 5 8-30v70h72V69l8 30 18-5-12-56-30-14-20 22z", "M60 24l6 36 18-4 16 12V24", "M96 66l-26 73", "M52 104l16-8M94 118h15M52 116l12-6", "M44 128h72"],
    stitch: ["M36 46l16-7M38 53l16-7M124 46l-16-7M122 53l-16-7"],
  },
  "bomber-jacket": {
    line: ["M58 28L32 40 20 100l16 5 10-32v54h68V73l10 32 16-5-12-60-26-12c-4 8-12 12-22 12s-18-4-22-12z", "M62 25c4 6 10 9 18 9s14-3 18-9", "M80 40v87", "M46 127v13h68v-13", "M23 87l16 5M137 87l-16 5", "M56 94l9 19M104 94l-9 19"],
    stitch: ["M54 131v6M62 131v6M70 131v6M90 131v6M98 131v6M106 131v6"],
  },
};

/** Drawings for the production stages, in order, on the same grid. */
export const STAGES: Drawing[] = [
  { line: ["M40 24h58l22 22v90H40z", "M98 24v22h22", "M58 76l14-12 8 6 8-6 14 12-8 10-4-3v29H70V83l-4 3z"], stitch: ["M54 44h30M54 126h52"] },
  { line: ["M52 26c10 8 46 8 56 0l10 18 24 4-14 24 4 22 14 20-24 6-10 20c-16-10-48-10-64 0l-10-20-24-6 14-20 4-22-14-24 24-4z"], stitch: ["M58 52c16 6 28 6 44 0M54 108c18-7 34-7 52 0"] },
  { line: ["M70 26h48a6 6 0 016 6v48l-58 58-52-52 50-60z", "M110 46a6 6 0 11-12 0 6 6 0 0112 0z", "M58 88l14 14 26-28"], stitch: ["M72 36h30M24 86l42 42"] },
  { line: ["M22 118c28-4 42-18 56-36s30-40 62-56", "M140 26c4 10-4 20-14 16-4-10 4-20 14-16z", "M22 118c10 20 36 18 52 6"], stitch: ["M20 138h120M20 148h120"] },
  { line: ["M26 56l54-26 54 26v54l-54 28-54-28z", "M26 56l54 26 54-26M80 82v56", "M52 43l54 27v22"], stitch: ["M40 106l22 11"] },
];
