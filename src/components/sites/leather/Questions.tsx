import Faq from "@/components/Faq";
import type { Facts } from "@/lib/settings";
import In from "../kit/In";

/** Answers built only from what is entered in the admin panel and written in the order process. */
const questions = (f: Facts) => [
  { q: "What is your minimum order?", a: `${f.moq} pieces per style. A single product can have its own minimum, shown on its page.` },
  { q: "How long does a first sample take?", a: `About ${f.sampleDays} days after the brief is agreed. The sample is sent for your approval before the bulk run.` },
  { q: "How long does bulk production take?", a: `${f.leadWeeks} weeks after you approve the sample.` },
  { q: "What do I send to get started?", a: "A sketch, a reference piece or a tech pack, with the leather, colour, lining and hardware you want." },
  { q: "Can you make leather goods under my own label?", a: "Yes. We make private label wallets, belts and jackets to your design and under your label." },
  { q: "What does a piece cost?", a: f.priceMin != null && f.priceMax != null ? `USD ${f.priceMin} to ${f.priceMax} per piece, depending on your specification.` : "Each order is quoted for your specification." },
  { q: "How do I get a quote?", a: "Fill in the short form on this page or email us. A person reads every request and replies by email." },
];

export default function Questions({ facts, items }: { facts: Facts; items?: { q: string; a: string }[] }) {
  return (
    <section id="faq" className="ls-sec ls-faq" aria-labelledby="faq-h">
      <In className="wrap"><Faq items={items ?? questions(facts)} email={facts.email} /></In>
    </section>
  );
}
