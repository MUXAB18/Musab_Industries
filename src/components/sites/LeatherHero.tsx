import { Anton } from "next/font/google";
import type { Facts } from "@/lib/settings";
import LeatherShowcase from "./LeatherShowcase";

const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton", display: "swap" });

export default function LeatherHero({ facts }: { facts: Facts }) {
  const wa = facts.whatsapp.replace(/\D/g, "");
  return (
    <section className={`lx-hero ${anton.variable}`} aria-labelledby="home-h">
      {/* rock base and loose stones, cut from the product photography */}
      <div className="lx-scene" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {[1, 2, 3, 4, 5].map((n) => <img key={n} className={`lx-stone s${n}`} src={`/hero/stone-${n}.webp`} alt="" />)}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="lx-rock" src="/hero/rock.webp" width={1302} height={144} alt="" />
      </div>
      <LeatherShowcase moq={facts.moq} sampleDays={facts.sampleDays}
        contact={
          <div className="lx-touch">
            <a href={`mailto:${facts.email}`} aria-label="Email Musab Leather">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
            </a>
            <a href={wa ? `https://wa.me/${wa}` : "#quote"} aria-label={wa ? "Message Musab Leather on WhatsApp" : "Open the quote form"}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z" /></svg>
            </a>
          </div>
        } />
    </section>
  );
}
