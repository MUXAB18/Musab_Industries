import type { CatalogProduct } from "@/config/businesses";
// No medical, regulatory or certification claims here unless they are verified and held.
// Add photos at public/products/surgical/<id>.webp, or set `image` here.
const material = "Stainless steel, grade to your specification";
export const surgicalProducts: CatalogProduct[] = [
  { id: "operating-scissors", image: "/surgical/scissors.webp?v=2", name: "Operating scissors", category: "scissors", tagline: "Straight or curved, sharp or blunt tips.", material, options: "Length, tip style and curve to your pattern.", finishes: ["Satin finish", "Mirror finish", "Laser marking"] },
  { id: "dissecting-scissors", image: "/products/surgical/dissecting-scissors.webp?v=3", name: "Dissecting scissors", category: "scissors", tagline: "Fine and heavy dissecting patterns.", material, options: "Length and blade profile to your pattern.", finishes: ["Satin finish", "Gold-coloured ring handles", "Laser marking"] },
  { id: "bandage-scissors", image: "/products/surgical/bandage-scissors.webp?v=3", name: "Bandage scissors", category: "scissors", tagline: "Angled blades with a blunt lower tip.", material, options: "Length and finish to order.", finishes: ["Satin finish", "Laser marking"] },
  { id: "tweezers", image: "/surgical/tweezers.webp?v=2", name: "Tweezers", category: "forceps", tagline: "Pointed, slanted and flat tip patterns.", material, options: "Tip shape, length and tension to order.", finishes: ["Satin finish", "Colour coating", "Laser marking"] },
  { id: "tissue-forceps", image: "/products/surgical/tissue-forceps.webp?v=3", name: "Tissue and dressing forceps", category: "forceps", tagline: "Serrated or toothed jaws.", material, options: "Jaw pattern and length to order.", finishes: ["Satin finish", "Laser marking"] },
  { id: "haemostatic-forceps", image: "/surgical/forceps.webp?v=2", name: "Haemostatic forceps", category: "forceps", tagline: "Locking ratchet, straight or curved jaws.", material, options: "Pattern, length and curve to order.", finishes: ["Satin finish", "Mirror finish", "Laser marking"] },
  { id: "needle-holder", image: "/surgical/holder.webp?v=2", name: "Needle holder", category: "holders", tagline: "Ratchet handles with serrated jaws.", material, options: "Length, jaw pattern and inserts to order.", finishes: ["Satin finish", "Gold-coloured ring handles", "Laser marking"] },
  { id: "scalpel-handle", image: "/products/surgical/scalpel-handle.webp?v=3", name: "Scalpel handle", category: "holders", tagline: "Standard handle sizes for replaceable blades.", material, options: "Handle number and length to order.", finishes: ["Satin finish", "Laser marking"] },
  { id: "retractor", image: "/products/surgical/retractor.webp?v=3", name: "Hand retractor", category: "holders", tagline: "Single and double-ended patterns.", material, options: "Blade size and length to order.", finishes: ["Satin finish", "Laser marking"] },
];
