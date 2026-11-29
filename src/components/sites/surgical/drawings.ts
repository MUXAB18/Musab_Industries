/** Line drawings of instruments on a 160 x 160 grid: outlines, then fine detail lines. */
import type { Drawing } from "../kit/Draw";

const ring = (x: number, y: number, r = 17) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;

const scissors: Drawing = {
  line: [ring(46, 120), ring(114, 120), "M57 107L80 76 112 20 97 68 80 76", "M103 107L80 76 48 20 63 68 80 76", "M76 76a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"],
  stitch: [],
};
const forceps: Drawing = {
  line: ["M70 24C62 62 46 102 38 140l8 2C58 112 72 82 80 58c8 24 22 54 34 84l8-2C114 102 98 62 90 24", "M70 24c0-14 20-14 20 0"],
  stitch: ["M62 74h12M57 87h12M86 74h12M91 87h12M52 100h11M97 100h11"],
};
const holder: Drawing = {
  line: [ring(48, 122, 16), ring(112, 122, 16), "M58 109L84 62V22a4 4 0 0 0-8 0v30", "M102 109L76 62", "M68 98h24", "M77 70a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"],
  stitch: ["M77 26h6M77 32h6M77 38h6M77 44h6"],
};

export const DRAWINGS: Record<string, Drawing> = {
  scissors, forceps, holders: holder,
  "operating-scissors": scissors,
  "dissecting-scissors": {
    line: [ring(46, 120), ring(114, 120), "M57 107C70 94 79 84 83 74 94 50 106 36 106 14 92 28 78 52 75 70", "M103 107C90 94 81 84 77 74 71 60 66 52 62 46", "M76 77a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"],
    stitch: [],
  },
  "bandage-scissors": {
    line: [ring(36, 112), ring(70, 132), "M48 100L84 80 128 30 100 68", "M80 119L90 90 112 76h28a7 7 0 0 0 0-14h-34L88 78", "M84 84a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"],
    stitch: [],
  },
  tweezers: {
    line: ["M22 130C58 110 92 70 118 24c5-9 20 0 14 9C108 78 76 120 40 144", "M22 130l-8 16M40 144l-18 8", "M120 38L58 108"],
    stitch: ["M82 62l12 10M76 70l12 10M70 78l12 10M64 86l12 10"],
  },
  "tissue-forceps": forceps,
  "haemostatic-forceps": {
    line: [ring(50, 122, 16), ring(110, 122, 16), "M60 109L82 66c6-14 6-26 4-44-6-2-10 2-10 8v26", "M100 109L76 66", "M68 100h24M72 106l16-5", "M77 72a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"],
    stitch: ["M78 30h6M78 37h6M78 44h6"],
  },
  "needle-holder": holder,
  "scalpel-handle": {
    line: ["M28 136L100 48l14 12-72 88a9 9 0 0 1-14-12z", "M100 48c8-16 24-32 40-36-1 20-10 38-26 48", "M106 44l20-16"],
    stitch: ["M50 118l12 10M58 108l12 10M66 98l12 10M74 88l12 10"],
  },
  retractor: {
    line: ["M54 42C50 22 26 18 20 34c-2 6 2 10 6 8", "M54 42l56 76", "M62 36l56 76", "M110 118c6 20 28 24 36 10 3-6-1-10-6-8", "M54 42l8-6M110 118l8-6"],
    stitch: ["M72 62l7-5M80 73l7-5M88 84l7-5"],
  },
};

/** Drawings for the production stages, in order, on the same grid. */
export const STAGES: Drawing[] = [
  { line: ["M36 22h66l22 22v94H36z", "M102 22v22h22", ring(64, 112, 9), ring(94, 112, 9), "M70 105l24-44M88 105L64 61"], stitch: ["M50 42h36M50 124h58"] },
  { line: ["M34 24h76v112H34z", "M50 50h44M50 68h44M50 86h26", ring(112, 114, 24), "M101 114l8 8 15-17"], stitch: ["M50 104h20"] },
  { line: [ring(68, 66, 40), "M97 95l39 39", "M46 84l42-36M50 62l36 20"], stitch: ["M44 52c8-12 24-18 36-14"] },
  { line: ["M30 60h84c10 0 22 4 30 14-14 2-28 8-34 20H62C58 78 46 68 30 66z", "M66 94v18l-18 16h76l-18-16V94", "M70 22l34 14-8 18-34-14z", "M79 46l-14 12"], stitch: ["M52 140h68"] },
  { line: ["M26 56l54-26 54 26v54l-54 28-54-28z", "M26 56l54 26 54-26M80 82v56", "M90 108l9 8 18-26"], stitch: ["M40 106l22 11"] },
];
