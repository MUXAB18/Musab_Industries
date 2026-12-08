import type { Post } from "./posts";

// Plain buyer guides for leather goods. No claims about certifications, awards or customers.
export const leatherPosts: Post[] = [
  {
    slug: "brief-a-leather-sample", topic: "Briefing",
    title: "How to brief a leather wallet, belt or jacket for your first sample",
    excerpt: "What to send so the first sample is close to right: reference, leather, colour, hardware and sizes.",
    minutes: 4,
    body: [
      { p: "A sample is the cheapest place to find a mistake, so the clearer the brief, the fewer rounds you need. You do not need a full tech pack on day one. You do need enough for us to cut the right panels in the right leather." },
      { h: "Start with a reference", p: "A sketch, a photo of a piece you like, or an existing product from your range all work. Mark what you want to keep and what you want to change. A reference with notes beats a long description." },
      { h: "Name the leather, the colour and the lining", p: "Say what kind of hide you have in mind, how thick it should be and what finish you want: smooth, pebbled or matte. Give a colour reference such as a Pantone code or a swatch you will post to us. For wallets and jackets, add the lining material and colour." },
      { h: "List the hardware and the stitching", p: "Buckles, zips, snaps and rivets each need a finish and a size. Note the thread colour and whether you want contrast or tone-on-tone stitching. If you are not sure, tell us the look you want and we will suggest options." },
      { h: "Give sizes and quantities", p: "For belts, send the width and the size run. For wallets, the closed dimensions and the number of card slots. For jackets, a size chart or a garment you want to match. State the quantity you plan to order so we can say what the minimum looks like for your style." },
      { h: "What can wait", p: "Packaging, carton marks and barcodes can be agreed after the sample is approved. Send the sample brief first and we will ask for the rest when it matters." },
    ],
  },
  {
    slug: "choosing-leather", topic: "Leather",
    title: "Choosing leather for wallets, belts and jackets: what to specify",
    excerpt: "Hide type, thickness, finish and colour: the four decisions that shape how a leather product looks, wears and costs.",
    minutes: 4,
    body: [
      { p: "Two wallets with the same pattern can feel completely different. The leather does most of the work. These are the four things to decide before you ask for a quote." },
      { h: "Hide type", p: "Full grain keeps the natural surface and shows the hide's character. Top grain is sanded to even the surface and usually takes a more uniform finish. Split and bonded leathers sit lower on price and wear differently. Tell us which you want and we will confirm what is available before anything is cut." },
      { h: "Thickness", p: "Thickness is measured in millimetres and changes with the product. A jacket needs a soft, thin hide that drapes. A belt needs a firm, thicker one that holds its shape. A wallet sits in between and is often skived thinner at the folds." },
      { h: "Finish", p: "Smooth finishes look clean and show scratches. Pebbled and embossed grains hide wear and give a more casual look. Matte and waxed finishes feel dry and age gradually. Ask for a swatch if the finish matters to your brand." },
      { h: "Colour", p: "Black is the easiest colour to repeat between runs. Browns and tans vary more from hide to hide, so approve the sample colour and keep a reference piece. If you need an exact match, send a physical swatch rather than a screen colour." },
      { h: "Approve it on a sample", p: "Photos help, but leather has to be seen and handled. The sample is where you check the hand feel, the colour in daylight and how the edges are finished before a bulk run begins." },
    ],
  },
  {
    slug: "logo-options-on-leather", topic: "Branding",
    title: "Logo options on leather: blind embossing, foil stamping and more",
    excerpt: "How each branding method looks and feels on leather, and which suits wallets, belts and jackets.",
    minutes: 3,
    body: [
      { p: "A logo is often the last thing added to a leather product and the first thing a customer sees. The method you pick changes the look, the cost and how the mark ages." },
      { h: "Blind embossing", p: "A heated die presses the logo into the leather with no colour. The result is subtle and tone on tone. It suits wallets, card holders and belts where you want a quiet mark." },
      { h: "Foil stamping", p: "The same pressing process, with a thin metallic foil transferred into the impression. Silver, gold and black foils are common. It reads clearly from a distance and suits a bolder, more visible mark." },
      { h: "Hot stamping and painted edges", p: "Hot stamping can also use pigment foils for colour. Painted edges are a separate finish that seals the cut edge of a belt or wallet in a chosen colour. Both help a plain piece feel finished." },
      { h: "Metal plates and woven labels", p: "A small engraved plate on a buckle or a woven label at the lining is a good option for jackets and belts. Send the logo as a vector file so the die or plate is cut cleanly." },
      { h: "What to send", p: "Send the logo as an AI, EPS or PDF vector file, the size you want it on the product and where it should sit. We will confirm what the method can reproduce, since very fine lines can close up on leather." },
    ],
  },
  {
    slug: "leather-minimums-and-lead-times", topic: "Ordering",
    title: "Minimum orders and lead times for private label leather goods",
    excerpt: "How minimums work, how long a sample takes, and what moves the dates on a bulk run.",
    minutes: 3,
    body: [
      { p: "Most delays on a first order come from unclear dates, not slow production. Here is how the timeline usually runs, so you can plan a launch around it." },
      { h: "Minimums are per style", p: "A minimum order is counted per style, not per colour or size across the whole order. Some products carry their own minimum, which is shown on the product page. If you are below it, send the request anyway and ask what is possible." },
      { h: "The sample comes first", p: "A sample is made in your specification and sent for approval before any bulk cutting. The days shown on the site run from the day the brief is agreed, so a complete brief shortens the start." },
      { h: "Bulk begins when you approve", p: "The bulk lead time runs from the day you approve the sample. Slow approval, late changes to hardware or a new colour all push the date. Approve as soon as you are sure and list every change in one message." },
      { h: "Plan the shipping window", p: "Add the shipping time to the production weeks. If you need stock for a season, work backwards from the date it must be on shelf and leave room for a second sample round." },
    ],
  },
];
