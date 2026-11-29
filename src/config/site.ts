// Single place to edit company facts. Values marked ASSUMED are placeholders to confirm.
export const site = {
  name: "Musab Industries",
  short: "Musab",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  email: "musabindustries@gmail.com", // public contact address; leather and surgical can be changed in Admin > Settings
  whatsapp: "+92 370 8316591", // public WhatsApp number; can be changed in Admin > Settings
  district: "Industrial area", // ASSUMED: set the real district
  minOrder: 100, // ASSUMED pieces per style
  sampleDays: 10, // ASSUMED
  leadWeeks: "4 to 6", // ASSUMED
  hours: "Monday to Saturday, 9:00 to 18:00", // ASSUMED
};

export const lines = [
  { id: "streetwear", title: "Streetwear and casual", items: "T-shirts, hoodies, denim, jackets", note: "Heavy jersey, brushed fleece, washed and dyed finishes." },
  { id: "uniforms", title: "Uniforms and workwear", items: "Corporate, medical, industrial", note: "Colour-matched runs that stay consistent across reorders." },
  { id: "sportswear", title: "Sportswear", items: "Jerseys, teamwear, activewear, track sets", note: "Sublimation printing and moisture-wicking knits." },
  { id: "private-label", title: "Private label and OEM", items: "Your design, your label, our production", note: "From tech pack or sketch to packed cartons." },
];

export const steps = [
  { n: "01", title: "Brief and tech pack", text: "Send a sketch, a reference garment or a full tech pack. We confirm fabric, fit and trims." },
  { n: "02", title: "Pattern and sample", text: "Patternmaking and a sample in your fabric, shipped for approval before any bulk run." },
  { n: "03", title: "Cutting and sewing", text: "Fabric is cut in lays, sewn on dedicated lines and measured against the approved sample." },
  { n: "04", title: "Finishing and checks", text: "Pressing, labels, packing and a final inspection on every carton lot." },
  { n: "05", title: "Shipping", text: "Packed to your carton and barcode specification and dispatched with full paperwork." },
];

export const fabrics = [
  { id: "jersey", short: "Jersey", name: "Cotton jersey", gsm: "180 to 240 gsm", use: "T-shirts, tees", rough: 0.85, sheen: 0.2 },
  { id: "pique", short: "Piqué", name: "Cotton piqué", gsm: "190 to 240 gsm", use: "Polos, uniforms", rough: 0.8, sheen: 0.15 },
  { id: "terry", short: "Terry", name: "French terry", gsm: "240 to 320 gsm", use: "Hoodies, sweatshirts", rough: 0.95, sheen: 0.05 },
  { id: "fleece", short: "Fleece", name: "Brushed fleece", gsm: "280 to 380 gsm", use: "Hoodies, sweatshirts", rough: 1, sheen: 0.05 },
  { id: "rib", short: "Rib", name: "Rib knit", gsm: "200 to 280 gsm", use: "Cuffs, collars, fitted tops", rough: 0.8, sheen: 0.12 },
  { id: "poly", short: "Poly mesh", name: "Performance poly mesh", gsm: "110 to 180 gsm", use: "Sportswear, teamwear", rough: 0.5, sheen: 0.6 },
  { id: "twill", short: "Twill", name: "Cotton twill", gsm: "200 to 300 gsm", use: "Workwear, uniforms", rough: 0.9, sheen: 0.1 },
  { id: "denim", short: "Denim", name: "Cotton denim", gsm: "280 to 380 gsm", use: "Jackets, workwear, jeans", rough: 0.95, sheen: 0.05 },
  { id: "ripstop", short: "Ripstop", name: "Ripstop poly-cotton", gsm: "100 to 180 gsm", use: "Uniforms, outerwear", rough: 0.6, sheen: 0.2 },
];

export const decorations = [
  { id: "screen", label: "Screen printing", note: "Flat, durable ink pushed through a mesh screen. Best for bold artwork in a few colours." },
  { id: "embroidery", label: "Embroidery", note: "Thread stitched straight into the fabric. Raised, premium and long lasting on logos." },
  { id: "sublimation", label: "Sublimation", note: "Dye bonds with polyester fibres, so full-colour artwork adds no feel. Works on polyester only." },
  { id: "labels", label: "Woven and printed labels", note: "Neck, hem and care labels that carry your brand and sizing." },
  { id: "transfer", label: "Heat transfer", note: "A printed film pressed on with heat. Fine detail, gradients and photo artwork." },
  { id: "wash", label: "Garment dye and wash", note: "Dyed or washed after sewing for a softer, lived-in look. Shown here on the whole swatch." },
];

export const faqs = (f: { minOrder: number; sampleDays: number; leadWeeks: string }) => [
  { q: "What is your minimum order?", a: `${f.minOrder} pieces per style. If you are testing a new design, tell us in your request and we will talk through the options.` },
  { q: "How long does a first sample take?", a: `About ${f.sampleDays} days after your tech pack is approved. We ship the sample for your approval before any bulk run starts.` },
  { q: "How long does bulk production take?", a: `${f.leadWeeks} weeks after you approve the sample. The exact time depends on quantity, fabric availability and decoration.` },
  { q: "Do I need a tech pack to get started?", a: "No. A sketch, a reference garment or photos with measurements is enough to begin. A full tech pack just makes the first sample closer to what you pictured. Our guide on preparing one is in the blog." },
  { q: "Can you make garments under my own label?", a: "Yes. Private label and OEM is one of our four product lines: your design, your label, our production. Woven and printed labels are part of the decoration options." },
  { q: "Which fabrics and decoration methods do you offer?", a: "Jersey, piqué, French terry, fleece, rib, poly mesh, twill, denim and ripstop, finished with screen printing, embroidery, sublimation, heat transfer, labels, or garment dye and wash. Use the fabric swatches above to compare them." },
  { q: "How do I get a quote?", a: "Fill in the short form above or email us. A person reads every request and replies by email." },
];
