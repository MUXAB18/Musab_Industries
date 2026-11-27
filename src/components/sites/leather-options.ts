// The leather opening screen. To change a picture, replace the file in public/hero/ (transparent background).
export const LEATHER_COLOURS = [
  { name: "Black", hex: null, swatch: "#050505" },
  { name: "Brown", hex: "#5c3320", swatch: "#4e2c1c" },
  { name: "Tan", hex: "#a86a3a", swatch: "#a9713f" },
];

type Item = {
  id: "jacket" | "wallet" | "belt"; label: string; plural: string; word: string; categoryId: string;
  text: string; image: { src: string; width: number; height: number };
};
export const SHOWCASE: Item[] = [
  { id: "jacket", label: "Jacket", plural: "Jackets", word: "JACKET", categoryId: "jackets", text: "We manufacture leather jackets to your design and under your label, for brands, retailers and distributors.", image: { src: "/hero/jacket.webp", width: 996, height: 980 } },
  { id: "belt", label: "Belt", plural: "Belts", word: "BELT", categoryId: "belts", text: "We manufacture leather belts to your width, buckle and finish, under your own label.", image: { src: "/hero/belt.webp?v=2", width: 641, height: 656 } },
  { id: "wallet", label: "Wallet", plural: "Wallets", word: "WALLET", categoryId: "wallets", text: "We manufacture leather wallets to your layout, with your logo on the leather.", image: { src: "/hero/wallet.webp?v=2", width: 910, height: 820 } },
];
