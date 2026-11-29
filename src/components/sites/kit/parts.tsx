import Link from "next/link";
import In from "./In";

export const Arrow = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

/** Section heading: the words rise out of a slot, and the line of text under it follows. `p` is the website's class prefix. */
export function Head({ p, id, title, children, side }: { p: string; id: string; title: string; children?: React.ReactNode; side?: React.ReactNode }) {
  return (
    <In className={`${p}-head`}>
      <div>
        <h2 id={id} className={`${p}-h`}><span>{title}</span></h2>
        {children && <p className={`${p}-lede`}>{children}</p>}
      </div>
      {side}
    </In>
  );
}

/** The closing call to send a request, used where the full form is not on the page. */
export function CtaBand({ p, text, href, label }: { p: string; text: string; href: string; label: string }) {
  return (
    <section className={`${p}-cta`}>
      <In className={`wrap ${p}-cta-in`}>
        <p className={`${p}-h`}><span>{text}</span></p>
        <Link href={href} className={`${p}-pill`}>{label} <Arrow /></Link>
      </In>
    </section>
  );
}
