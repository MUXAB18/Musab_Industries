"use client";
import { useState } from "react";

export default function Faq({ items, email }: { items: { q: string; a: string }[]; email: string }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="faq">
      <div className="faq-head">
        <p className="eyebrow">Questions</p>
        <h2 id="faq-h">Frequently asked questions</h2>
        <p className="lede">Anything else? Email <a className="link-draw" href={`mailto:${email}`}>{email}</a> and a person will reply.</p>
      </div>
      <ul className="faq-list">
        {items.map((it, i) => {
          const on = open === i;
          return (
            <li key={it.q} className={on ? "on" : ""}>
              <h3>
                <button type="button" aria-expanded={on} aria-controls={`faq-a-${i}`} id={`faq-q-${i}`} onClick={() => setOpen(on ? null : i)}>
                  <span>{it.q}</span>
                  <i aria-hidden="true" />
                </button>
              </h3>
              <div className="faq-a" id={`faq-a-${i}`} role="region" aria-labelledby={`faq-q-${i}`}>
                <div><p>{it.a}</p></div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
