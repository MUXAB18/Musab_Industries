export type Block = { h?: string; p: string };
export type Post = { slug: string; topic: string; title: string; excerpt: string; minutes: number; body: Block[] };

export const posts: Post[] = [
  {
    slug: "prepare-a-tech-pack", topic: "Briefing",
    title: "How to prepare a tech pack for your first sample",
    excerpt: "The few pages that save weeks of back and forth: what to include, and what can wait.",
    minutes: 4,
    body: [
      { p: "A tech pack is the document a factory builds from. It does not need to be perfect to start a sample, but the clearer it is, the closer the first sample lands to what you pictured." },
      { h: "Start with the garment", p: "Add a flat sketch of the front and back, plus any side details. Mark the seams, stitching style, hem depth and where labels sit. A reference garment you already own is just as useful. Send photos and measurements of it." },
      { h: "Name the fabric", p: "State the fabric type, the weight in gsm and the colour. If you have a swatch or a Pantone reference, include it. If you are unsure, say what the garment is for and we will suggest options." },
      { h: "Give a size chart", p: "List the measurements for each size you plan to order, and how they are taken. Even a single base size with grading rules is enough to start." },
      { h: "Describe the decoration", p: "Add the artwork files, the size and position of each print or embroidery, and the number of colours. Vector files give the cleanest results." },
      { h: "What can wait", p: "Packing details, barcodes and carton specifications can be settled once the sample is approved." },
    ],
  },
  {
    slug: "choosing-fabric-weight", topic: "Fabrics",
    title: "Choosing fabric weight: what gsm really tells you",
    excerpt: "Grams per square metre is the quickest way to compare fabrics. Here is how to read it.",
    minutes: 3,
    body: [
      { p: "GSM is the weight of one square metre of fabric. It is not a quality score, but it predicts how a garment hangs, feels and wears." },
      { h: "Light fabrics", p: "Fabrics at the lighter end suit warm weather, sportswear and layering. They drape easily and dry quickly, but show less structure." },
      { h: "Mid-weight fabrics", p: "This is where most t-shirts, polos and uniforms sit. They keep their shape through repeated washing while staying comfortable." },
      { h: "Heavy fabrics", p: "Fleece, terry and denim sit at the heavier end. They feel substantial, hold warmth and give hoodies and workwear their structure." },
      { h: "Weight is not everything", p: "Two fabrics with the same gsm can feel very different depending on the fibre, the knit or weave and the finish. Always approve a swatch or a sample before a bulk run." },
    ],
  },
  {
    slug: "choosing-a-decoration-method", topic: "Decoration",
    title: "Screen printing, embroidery or sublimation: which finish fits?",
    excerpt: "Each method suits different artwork, fabrics and quantities. A quick way to choose.",
    minutes: 4,
    body: [
      { p: "The right decoration depends on your artwork, the fabric and how the garment will be used." },
      { h: "Screen printing", p: "Ink is pushed through a mesh screen onto the fabric. It is durable and works well for bold artwork in a small number of colours, especially on larger runs." },
      { h: "Embroidery", p: "Thread is stitched into the garment, giving a raised, premium finish. It suits logos and text on caps, polos and workwear, and less so very fine detail." },
      { h: "Sublimation", p: "Dye turns to gas and bonds with polyester fibres, so full-colour artwork adds no feel to the surface. It only works on polyester or polyester-rich fabrics, which is why it is popular for teamwear." },
      { h: "Heat transfer", p: "A printed film is pressed on with heat. It handles fine detail, gradients and photo artwork, and suits shorter runs and varied designs." },
      { h: "Not sure?", p: "Send your artwork and fabric choice with your quote request and we will recommend a method and show it on a sample." },
    ],
  },
];

import { leatherPosts } from "./posts-leather";
import { surgicalPosts } from "./posts-surgical";
/** The guides shipped with the code for each business. */
export const shippedPosts = (slug: string): Post[] => (slug === "leather" ? leatherPosts : slug === "surgical" ? surgicalPosts : posts);
