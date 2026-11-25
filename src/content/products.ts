export type Category = "streetwear" | "uniforms" | "sportswear";
export type Product = {
  id: string; // matches /public/<id>-front|side|back.webp
  name: string;
  category: Category;
  tagline: string;
  fabric: string;
  weight: string;
  decoration: string[];
  options: string;
  tint?: "self" | "mask"; // self: white garment tinted from its own image; mask: uses -tint files
  tint2?: boolean;
  colors?: string[];
  trimColors?: string[];
  fixed?: string; // note for garments shown in their real finish
};

export const categories: { id: "all" | Category; label: string }[] = [
  { id: "all", label: "All products" },
  { id: "streetwear", label: "Streetwear and casual" },
  { id: "uniforms", label: "Uniforms and workwear" },
  { id: "sportswear", label: "Sportswear" },
];

export const PALETTE = [
  { name: "Navy", hex: "#16294d" }, { name: "Sky", hex: "#6f93bd" }, { name: "Teal", hex: "#1c6b63" }, { name: "Cream", hex: "#ece6d6" },
  { name: "Black", hex: "#1b1c1f" }, { name: "Olive", hex: "#56704a" }, { name: "Brick", hex: "#b13a23" }, { name: "Royal", hex: "#1f5fc4" }, { name: "White", hex: "#fbfaf6" }, { name: "Gold", hex: "#e0b020" },
];

export const products: Product[] = [
  { id: "tee", name: "T-shirt", category: "streetwear", tagline: "The everyday blank, built to your fit.", fabric: "Cotton jersey", weight: "180 to 240 gsm", decoration: ["Screen printing", "Embroidery", "Heat transfer", "Woven labels"], options: "Regular, boxy or oversized fit. Crew or V neck.", tint: "self", colors: ["#fbfaf6", "#1b1c1f", "#16294d", "#ece6d6"] },
  { id: "hoodie", name: "Hoodie", category: "streetwear", tagline: "Heavy, brushed and cut with room to move.", fabric: "French terry or brushed fleece", weight: "240 to 380 gsm", decoration: ["Screen printing", "Embroidery", "Garment dye and wash", "Woven labels"], options: "Pullover or zip. Kangaroo pocket, lined hood.", tint: "self", colors: ["#1b1c1f", "#16294d", "#56704a", "#ece6d6"] },
  { id: "denim", name: "Denim jacket", category: "streetwear", tagline: "Washed indigo with a worn-in hand.", fabric: "Cotton denim", weight: "280 to 380 gsm", decoration: ["Garment dye and wash", "Embroidery", "Woven labels"], options: "Classic trucker cut. Wash and hardware to your reference.", fixed: "Shown in washed indigo." },
  { id: "jacket", name: "Leather jacket", category: "streetwear", tagline: "Biker styling with quilted shoulders and zips.", fabric: "Leather", weight: "Made to your hide spec", decoration: ["Embroidery", "Woven labels"], options: "Zip pockets, quilted panels, custom hardware.", fixed: "Shown in black leather." },
  { id: "blazer", name: "Corporate blazer", category: "uniforms", tagline: "Clean tailoring for front-of-house teams.", fabric: "Suiting blend", weight: "Made to your cloth spec", decoration: ["Embroidery", "Woven labels"], options: "Single breasted, two button. Chest logo placement.", fixed: "Shown in navy." },
  { id: "scrubs", name: "Medical scrubs", category: "uniforms", tagline: "Soft, easy care and colour matched across runs.", fabric: "Cotton twill or poly-cotton", weight: "180 to 260 gsm", decoration: ["Embroidery", "Woven labels"], options: "V neck, chest pocket. Tops and trousers in matching dye lots.", fixed: "Shown in teal." },
  { id: "industrial", name: "Work jacket", category: "uniforms", tagline: "Hi-vis tape and utility pockets for site crews.", fabric: "Cotton twill or ripstop", weight: "200 to 300 gsm", decoration: ["Embroidery", "Heat transfer", "Woven labels"], options: "Reflective tape, chest and hip pockets, zip front.", fixed: "Shown in navy with reflective tape." },
  { id: "jersey", name: "Sports jersey", category: "sportswear", tagline: "Breathable mesh with contrast piping.", fabric: "Performance poly mesh", weight: "110 to 180 gsm", decoration: ["Sublimation", "Heat transfer", "Woven labels"], options: "Full-colour sublimation, names and numbers.", tint: "mask", colors: ["#fbfaf6", "#1f5fc4", "#b13a23", "#1b1c1f"] },
  { id: "team", name: "Team shirt", category: "sportswear", tagline: "Two-colour training shirts for clubs and squads.", fabric: "Performance poly mesh", weight: "110 to 180 gsm", decoration: ["Sublimation", "Heat transfer", "Screen printing"], options: "Body and trim colours chosen separately.", tint: "mask", tint2: true, colors: ["#fbfaf6", "#16294d", "#b13a23", "#1c6b63"], trimColors: ["#16294d", "#e0b020", "#fbfaf6", "#1b1c1f"] },
  { id: "active", name: "Activewear top", category: "sportswear", tagline: "Fitted, light and quick to dry.", fabric: "Performance knit", weight: "120 to 200 gsm", decoration: ["Heat transfer", "Screen printing", "Woven labels"], options: "Raglan sleeve, athletic fit.", tint: "self", colors: ["#fbfaf6", "#1b1c1f", "#1c6b63", "#6f93bd"] },
  { id: "track", name: "Track jacket", category: "sportswear", tagline: "Zip-through with ribbed cuffs and hem.", fabric: "Poly tricot or French terry", weight: "180 to 300 gsm", decoration: ["Embroidery", "Heat transfer", "Woven labels"], options: "Contrast trim. Matches the track trousers.", tint: "mask", tint2: true, colors: ["#16294d", "#1b1c1f", "#fbfaf6", "#b13a23"], trimColors: ["#fbfaf6", "#e0b020", "#b13a23", "#16294d"] },
  { id: "trackpants", name: "Track trousers", category: "sportswear", tagline: "Drawcord waist and tapered leg.", fabric: "Poly tricot or French terry", weight: "180 to 300 gsm", decoration: ["Embroidery", "Heat transfer", "Woven labels"], options: "Zip pockets, cuffed or open hem.", tint: "mask", tint2: true, colors: ["#16294d", "#1b1c1f", "#fbfaf6", "#b13a23"], trimColors: ["#fbfaf6", "#e0b020", "#b13a23", "#16294d"] },
  { id: "shorts", name: "Sports shorts", category: "sportswear", tagline: "Lightweight, with a drawcord waist.", fabric: "Performance poly mesh", weight: "110 to 180 gsm", decoration: ["Sublimation", "Heat transfer", "Screen printing"], options: "Side-seam pockets, inner or no lining.", tint: "mask", tint2: true, colors: ["#fbfaf6", "#16294d", "#1b1c1f", "#1f5fc4"], trimColors: ["#fbfaf6", "#e0b020", "#b13a23", "#16294d"] },
];
