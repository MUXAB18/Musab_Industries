import Faq from "@/components/Faq";
import type { Facts } from "@/lib/settings";
import In from "../kit/In";

export const MARKET_NOTE = "Requirements for instruments differ by market. Tell us where you will sell, and we will confirm in writing what we can and cannot supply before you order.";

/** Answers built only from what is entered in the admin panel and written in the order process. */
const questions = (f: Facts) => [
  { q: "What is your minimum order?", a: `${f.moq} pieces per style. A single product can have its own minimum, shown on its page.` },
  { q: "How long does a first sample take?", a: `About ${f.sampleDays} days after the specification is agreed. The sample is sent for your inspection and written approval.` },
  { q: "How long does bulk production take?", a: `${f.leadWeeks} weeks after you approve the sample.` },
  { q: "What do I send to get started?", a: "A catalogue number, drawing or sample, with the pattern, size, steel grade and finish you want." },
  { q: "Can instruments carry my own mark?", a: "Laser marking is one of the finishes you can choose. Tell us what the mark should say and send your artwork." },
  { q: "What about the rules in my market?", a: MARKET_NOTE },
  { q: "What does a piece cost?", a: f.priceMin != null && f.priceMax != null ? `USD ${f.priceMin} to ${f.priceMax} per piece, depending on your specification.` : "Each order is quoted for your specification." },
  { q: "How do I get a quote?", a: "Fill in the short form on this page or email us. A person reads every request and replies by email." },
];

export default function Questions({ facts, items }: { facts: Facts; items?: { q: string; a: string }[] }) {
  return (
    <section id="faq" className="ss-sec ss-faq" aria-labelledby="faq-h">
      <In className="wrap"><Faq items={items ?? questions(facts)} email={facts.email} /></In>
    </section>
  );
}
