/** Line drawings for the production stages, in order, on a 160 x 160 grid. */
import type { Drawing } from "../kit/Draw";

export const STAGES: Drawing[] = [
  { line: ["M36 22h66l22 22v94H36z", "M102 22v22h22", "M62 66l12-9c3 5 9 5 12 0l12 9-7 12-5-3v31H68V75l-5 3z"], stitch: ["M50 42h36M50 124h58"] },
  { line: ["M30 36c8 8 28 8 36 0l24 12-9 20-11-5v60H26V63l-11 5-9-20z", "M104 44h40a6 6 0 016 6v74a6 6 0 01-6 6h-40a6 6 0 01-6-6V50a6 6 0 016-6z", "M112 66h26M112 84h18"], stitch: ["M36 112h24"] },
  { line: ["M30 40a14 14 0 1028 0a14 14 0 10-28 0", "M30 92a14 14 0 1028 0a14 14 0 10-28 0", "M55 48l81 52M55 84l81-52", "M82 66h.1"], stitch: ["M20 130h120M20 142h120"] },
  { line: ["M26 108c0-30 24-48 60-48h40l12 48z", "M86 60V42h40v18", "M22 122h120"], stitch: ["M44 94h78M58 82h60"] },
  { line: ["M26 56l54-26 54 26v54l-54 28-54-28z", "M26 56l54 26 54-26M80 82v56", "M90 108l9 8 18-26"], stitch: ["M40 106l22 11"] },
];
