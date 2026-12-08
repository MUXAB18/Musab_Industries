import type { Post } from "./posts";

// Plain buyer guides for stainless steel instruments. No medical, regulatory or certification claims here.
export const surgicalPosts: Post[] = [
  {
    slug: "brief-surgical-instruments", topic: "Briefing",
    title: "What to send when you ask for a quote on stainless steel instruments",
    excerpt: "The details that let us quote and sample an instrument pattern without guesswork.",
    minutes: 4,
    body: [
      { p: "Instrument patterns are named differently in different markets, so a name alone is rarely enough. A short, complete brief saves several rounds of questions." },
      { h: "The pattern and the size", p: "Give the pattern name or number you use, the overall length and whether the tips are straight or curved, sharp or blunt. If you have a catalogue page or a reference piece, send a photo with the length marked." },
      { h: "The steel and the finish", p: "Tell us the stainless steel grade you want, or the use you have in mind, and we will confirm what suits it. Choose a finish: a satin matt finish hides marks, a mirror polish looks brighter and shows them." },
      { h: "Marking and packing", p: "Say whether you want your logo or a pattern code laser marked, and where. Note how each piece should be packed, for example individual pouches or a bulk carton. Send your logo as a vector file." },
      { h: "Quantity and timing", p: "State the quantity per pattern you plan to order and the date you need stock. The minimum is counted per pattern, and the product page shows it." },
    ],
  },
  {
    slug: "stainless-steel-grades-and-finishes", topic: "Materials",
    title: "Stainless steel grades and finishes for instruments: a buyer's overview",
    excerpt: "How to talk about steel and finish when you specify instruments, without needing a metallurgy degree.",
    minutes: 4,
    body: [
      { p: "When you ask for stainless steel instruments, the word stainless covers several families of steel. The right one depends on what the instrument does." },
      { h: "Hardenable steels for cutting and gripping", p: "Instruments with an edge or a gripping jaw, such as scissors and needle holders, are normally made from martensitic stainless steels that can be hardened by heat treatment. This lets the edge hold and the jaws keep their shape." },
      { h: "Softer steels for other parts", p: "Parts that do not need to be hardened, such as some retractors and trays, can use austenitic grades that resist corrosion and are easier to form. Tell us how the instrument is used and we will suggest a grade." },
      { h: "Satin and mirror finish", p: "A satin finish is brushed and matt. It reduces glare and hides light scratches. A mirror finish is polished bright. Many buyers choose satin for instruments held under bright light." },
      { h: "Ask for the grade in writing", p: "Always confirm the grade and finish in the quote. Do not rely on the word stainless alone, and check the sample against what was agreed before approving a bulk run." },
    ],
  },
  {
    slug: "scissors-forceps-and-holders", topic: "Products",
    title: "Scissors, forceps and holders: the patterns buyers ask for most",
    excerpt: "A plain guide to the main instrument families and the options that change between patterns.",
    minutes: 3,
    body: [
      { p: "Most requests we see fall into three families. Knowing the options in each makes the brief much shorter." },
      { h: "Scissors", p: "Operating, dissecting and bandage scissors differ in blade shape and tip. Choose straight or curved blades, sharp or blunt tips, and the overall length. Fine dissecting patterns use slimmer blades than heavy ones." },
      { h: "Forceps and tweezers", p: "Jaws can be smooth, serrated or toothed. Tissue and dressing forceps are held like tweezers, while haemostatic forceps have a locking ratchet. Specify the jaw pattern, tip shape and length." },
      { h: "Holders and retractors", p: "Needle holders have ratchet handles with serrated jaws. Scalpel handles come in standard numbered sizes for replaceable blades. Hand retractors come in single and double-ended patterns with a chosen blade size." },
      { h: "Name the standard you follow", p: "If you work to a catalogue or a pattern number, tell us. If you need a variation, such as a longer handle or a different jaw, mark it on a drawing and we will confirm it on the sample." },
    ],
  },
  {
    slug: "laser-marking-and-packing", topic: "Branding",
    title: "Laser marking and packing for private label instruments",
    excerpt: "How a logo or pattern code is marked on steel, and the packing choices to settle before bulk.",
    minutes: 3,
    body: [
      { p: "A clear, durable mark makes an instrument look like yours. It also helps your customers find the pattern they need again." },
      { h: "Laser marking", p: "A laser etches the surface of the steel, so the mark does not peel or wash off. It suits a logo, a pattern code or a size, usually on the handle or shank. Keep text a reasonable size, since very fine lines can blur on small surfaces." },
      { h: "Where the mark goes", p: "Pick a flat area that stays visible when the instrument is in use, such as the shank of scissors or the handle of forceps. Tell us the position on a photo or drawing." },
      { h: "Artwork", p: "Send the logo as a vector file in black on white. We will place it on the sample so you can see the size and position before bulk marking begins." },
      { h: "Packing", p: "Decide early whether you want individual pouches, boxes, trays or bulk cartons, and any label or barcode on the pack. Packing choices affect the weight and the shipping cost." },
    ],
  },
];
