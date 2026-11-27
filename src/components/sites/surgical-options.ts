// The owner's instrument pictures, marked with the Musab logo by scripts/brand_*.py.
// No medical or certification claims here.
export type Instrument = {
  id: string; label: string; word: string; title: [string, string]; categoryId: string; text: string; alt: string;
  image: { src: string; width: number; height: number };
};
export const INSTRUMENTS: Instrument[] = [
  { id: "scissors", label: "Scissors", word: "SCISSORS", title: ["Surgical", "scissors"], categoryId: "scissors", alt: "Surgical scissors marked with the Musab logo", text: "We make operating, dissecting and bandage scissors to your pattern, length and finish, under your own label.", image: { src: "/surgical/scissors.webp?v=2", width: 1485, height: 965 } },
  { id: "forceps", label: "Forceps", word: "FORCEPS", title: ["Haemostatic", "forceps"], categoryId: "forceps", alt: "Haemostatic forceps marked with the Musab logo", text: "We make locking forceps with straight or curved jaws to your pattern, length and finish.", image: { src: "/surgical/forceps.webp?v=2", width: 1454, height: 953 } },
  { id: "tweezers", label: "Tweezers", word: "TWEEZERS", title: ["Surgical", "tweezers"], categoryId: "forceps", alt: "Angled tweezers marked with the Musab logo", text: "We make tweezers and dressing forceps with your choice of tip shape, length and tension.", image: { src: "/surgical/tweezers.webp?v=2", width: 1513, height: 837 } },
  { id: "holder", label: "Holders", word: "HOLDERS", title: ["Needle", "holders"], categoryId: "holders", alt: "Needle holder with gold-coloured ring handles, marked with the Musab logo", text: "We make needle holders to your length and jaw pattern, with gold-coloured ring handles on request.", image: { src: "/surgical/holder.webp?v=2", width: 1522, height: 877 } },
];
