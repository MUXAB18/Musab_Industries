import { Barlow_Condensed } from "next/font/google";
import type { Facts } from "@/lib/settings";
import SurgicalShowcase from "./SurgicalShowcase";

const condensed = Barlow_Condensed({ weight: "700", subsets: ["latin"], variable: "--font-condensed", display: "swap" });

export default function SurgicalHero({ facts }: { facts: Facts }) {
  const wa = facts.whatsapp.replace(/\D/g, "");
  return (
    <section className={`sx-hero ${condensed.variable}`} aria-labelledby="home-h">
      <div className="sx-split" aria-hidden="true" />
      <SurgicalShowcase moq={facts.moq} sampleDays={facts.sampleDays}
        contact={
          <div className="sx-touch">
            <a href={`mailto:${facts.email}`} aria-label="Email Musab Surgical">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
            </a>
            <a href={wa ? `https://wa.me/${wa}` : "#quote"} aria-label={wa ? "Message Musab Surgical on WhatsApp" : "Open the quote form"}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z" /></svg>
            </a>
          </div>
        } />
    </section>
  );
}
