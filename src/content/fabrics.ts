export type Level = "best" | "good" | "no";
export type FabricDetail = {
  feel: string; // one line on the hand-feel
  made: string; // composition and construction
  best: string[]; // garments
  breath: number; warmth: number; stretch: number; structure: number; // 1 to 5, typical
  deco: Record<"screen" | "embroidery" | "sublimation" | "labels" | "transfer" | "wash", Level>;
  care: string;
};

/** Ratings are typical values for the fabric family. Exact figures depend on yarn, knit and finish. */
export const fabricDetails: Record<string, FabricDetail> = {
  jersey: { feel: "Smooth, light and soft against the skin.", made: "Single-knit cotton, combed or ring-spun yarn.", best: ["T-shirts", "Long sleeves", "Basics"], breath: 4, warmth: 2, stretch: 3, structure: 2, deco: { screen: "best", embroidery: "good", sublimation: "no", labels: "best", transfer: "best", wash: "best" }, care: "Pre-shrunk on request. Garment dye gives a soft, lived-in colour." },
  pique: { feel: "Textured, airy and holds its shape.", made: "Cotton knit with a raised honeycomb surface.", best: ["Polos", "Uniform shirts"], breath: 4, warmth: 2, stretch: 2, structure: 3, deco: { screen: "good", embroidery: "best", sublimation: "no", labels: "best", transfer: "good", wash: "best" }, care: "Wears well through repeated industrial washing." },
  terry: { feel: "Smooth outside, soft looped pile inside.", made: "Cotton knit with loops on the inside face.", best: ["Hoodies", "Sweatshirts", "Joggers"], breath: 3, warmth: 3, stretch: 2, structure: 3, deco: { screen: "best", embroidery: "best", sublimation: "no", labels: "best", transfer: "good", wash: "best" }, care: "Loop back stays soft after wash. Mid-weight for three seasons." },
  fleece: { feel: "Dense, brushed and warm.", made: "Cotton or blend knit with a brushed inner face.", best: ["Heavy hoodies", "Winter sweatshirts"], breath: 2, warmth: 5, stretch: 2, structure: 3, deco: { screen: "best", embroidery: "best", sublimation: "no", labels: "best", transfer: "good", wash: "best" }, care: "The brushed face can pill if not finished well. We anti-pill on request." },
  rib: { feel: "Stretchy, close and springy.", made: "Knit with vertical ribs that pull back after stretching.", best: ["Cuffs", "Collars", "Fitted tops"], breath: 3, warmth: 2, stretch: 5, structure: 1, deco: { screen: "good", embroidery: "good", sublimation: "no", labels: "best", transfer: "good", wash: "good" }, care: "Chosen for recovery: it keeps its shape after repeated wear." },
  poly: { feel: "Light, cool and quick to dry.", made: "Polyester knit with an open mesh structure.", best: ["Jerseys", "Team wear", "Shorts", "Activewear"], breath: 5, warmth: 1, stretch: 4, structure: 1, deco: { screen: "good", embroidery: "no", sublimation: "best", labels: "good", transfer: "best", wash: "no" }, care: "Moisture-wicking. Sublimation bonds with the fibres, so artwork never cracks or peels." },
  twill: { feel: "Firm, flat and hard wearing.", made: "Woven cotton with a diagonal rib.", best: ["Workwear", "Uniforms", "Scrubs"], breath: 3, warmth: 3, stretch: 1, structure: 5, deco: { screen: "best", embroidery: "best", sublimation: "no", labels: "best", transfer: "good", wash: "best" }, care: "Strong colour retention, which suits colour-matched reorders." },
  denim: { feel: "Heavy, rugged and softens with wear.", made: "Woven cotton twill, indigo warp and pale weft.", best: ["Jackets", "Workwear", "Jeans"], breath: 2, warmth: 4, stretch: 1, structure: 5, deco: { screen: "good", embroidery: "best", sublimation: "no", labels: "best", transfer: "good", wash: "best" }, care: "Wash and fade are set after sewing, so every piece in a run matches." },
  ripstop: { feel: "Light, crisp and tear resistant.", made: "Poly-cotton woven with a reinforcing grid.", best: ["Uniforms", "Outerwear", "Light jackets"], breath: 3, warmth: 2, stretch: 1, structure: 4, deco: { screen: "good", embroidery: "good", sublimation: "no", labels: "best", transfer: "good", wash: "no" }, care: "The grid stops small tears from spreading." },
};

export const pairings: { garment: string; fabric: string; why: string }[] = [
  { garment: "T-shirt", fabric: "jersey", why: "Soft and light, and prints cleanly." },
  { garment: "Polo", fabric: "pique", why: "Holds its collar and shape through hard use." },
  { garment: "Hoodie", fabric: "terry", why: "Soft loops inside, smooth face for print." },
  { garment: "Winter hoodie", fabric: "fleece", why: "Maximum warmth from a brushed face." },
  { garment: "Jersey and shorts", fabric: "poly", why: "Cool, quick drying, full-colour sublimation." },
  { garment: "Workwear", fabric: "twill", why: "Firm, durable and consistent across reorders." },
  { garment: "Denim jacket", fabric: "denim", why: "Heavy, structured and washes well." },
  { garment: "Light outerwear", fabric: "ripstop", why: "Crisp, light and tear resistant." },
];
