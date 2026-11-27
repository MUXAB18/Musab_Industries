"use client";
import { useEffect, useRef, useState } from "react";
import { businesses, type Slug } from "@/config/businesses";
import { COUNTRIES } from "@/lib/countries";
import { GLYPHS } from "@/components/sites/glyphs";
import { track, UTM_KEY } from "@/components/Tracking";

type Errs = Record<string, string[] | undefined>;
type V = { category: string; quantity: string; details: string; name: string; company: string; email: string; phone: string; country: string; companyWebsite: string; targetPrice: string; fax: string };
const EMPTY: V = { category: "", quantity: "", details: "", name: "", company: "", email: "", phone: "", country: "", companyWebsite: "", targetPrice: "", fax: "" };

const CLOTHING_CATS = [
  { v: "Streetwear and casual", s: "Tees, hoodies, denim, jackets" },
  { v: "Uniforms and workwear", s: "Corporate, healthcare, industrial" },
  { v: "Sportswear", s: "Jerseys, teamwear, activewear" },
  { v: "Other", s: "Something different" },
];
const STEPS = ["Product", "Quantity", "Details", "You"];
const FONTS: [string, string][] = [["Bold sans", "800 1.1rem var(--font-josefin), sans-serif"], ["Elegant serif", "600 1.15rem Georgia, serif"], ["Handwritten", "italic 600 1.15rem 'Brush Script MT', cursive"], ["Condensed caps", "700 1rem 'Arial Narrow', sans-serif"], ["Typewriter", "500 1rem 'Courier New', monospace"]];
const INK: [string, string][] = [["White", "#ffffff"], ["Black", "#1b1c1f"], ["Navy", "#16294d"], ["Gold", "#e0b020"], ["Red", "#c0392b"], ["Silver", "#b8bcc4"]];
const PLACE = ["Chest", "Back", "Sleeve", "Neck label", "Hem tag"];
const FIELD_STEP: Record<string, number> = { category: 0, quantity: 1, targetPrice: 1, details: 2, name: 3, company: 3, email: 3, phone: 3, country: 3, companyWebsite: 3 };

function Icon({ i }: { i: number }) {
  const body = <path d="M9 6l-6 3 2.5 5 3-1.5V26h13V12.5l3 1.5L27 9l-6-3c-.6 2-2.6 3.4-6 3.4S9.6 8 9 6z" />;
  return (
    <svg viewBox="0 0 30 32" width="30" height="32" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {body}
      {i === 1 && <path d="M15 9.4V26M12 6l3 3.4L18 6" />}
      {i === 2 && <path d="M7 16h16M7 20h16" />}
      {i === 3 && <rect x="11.5" y="15" width="7" height="5" rx="1" />}
      {i === 4 && <path d="M15 15v5M12.5 17.5h5" />}
    </svg>
  );
}

export default function QuoteForm({ business, email, minOrder, sampleDays, initialCategory = "", initialDetails = "", children }: { business: Slug; email: string; minOrder: number; sampleDays: number; initialCategory?: string; initialDetails?: string; children?: React.ReactNode }) {
  const b = businesses[business];
  const clothing = business === "clothing";
  const CATS = clothing ? CLOTHING_CATS : [...b.categories.map((c) => ({ v: c.label, s: c.blurb })), { v: "Other", s: "Something different" }];
  const GARMENTS: Record<string, string[]> = Object.fromEntries(b.categories.map((c) => [c.label, c.sub]));
  const IDEAS = b.quoteIdeas;
  const QTY = [1, 2, 5, 10, 25].map((m) => m * minOrder);
  const [step, setStep] = useState(0);
  const [garment, setGarment] = useState("");
  const [pl, setPl] = useState({ text: "", font: "", ink: "", place: "" });
  const [files, setFiles] = useState<File[]>([]);
  const [fileErr, setFileErr] = useState("");
  const [dir, setDir] = useState(1);
  const [v, setV] = useState<V>({ ...EMPTY, category: initialCategory, details: initialDetails });
  const [state, setState] = useState<"idle" | "sending" | "ok" | "bad">("idle");
  const [plOn, setPlOn] = useState(false);
  const isPL = plOn;
  const [msg, setMsg] = useState("");
  const [errs, setErrs] = useState<Errs>({});
  const [local, setLocal] = useState("");
  const area = useRef<HTMLDivElement>(null);

  const set = (k: keyof V, val: string) => { setV((p) => ({ ...p, [k]: val })); setLocal(""); if (errs[k]) setErrs((e) => ({ ...e, [k]: undefined })); };
  const qty = Number(v.quantity) || 0;

  // move focus to the first control of the new step (without scrolling the page)
  useEffect(() => {
    const t = setTimeout(() => { area.current?.querySelector<HTMLElement>("input:not([tabindex='-1']), textarea")?.focus({ preventScroll: true }); }, 380);
    return () => clearTimeout(t);
  }, [step]);

  const check = (s: number): string => {
    if (s === 0 && !v.category) return "Pick the closest product line.";
    if (s === 1 && qty < 1) return "Enter how many pieces per style.";
    if (s === 2 && v.details.trim().length < 10) return "Describe what you need in a few words.";
    if (s === 3) {
      if (v.name.trim().length < 2) return "Enter your name.";
      if (v.company.trim().length < 2) return "Enter your company or brand.";
      if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) return "Enter a valid email.";
      if (!v.country) return "Choose your country.";
    }
    return "";
  };
  const go = (to: number) => { setDir(to > step ? 1 : -1); setStep(to); setLocal(""); };
  const next = () => { const m = check(step); if (m) { setLocal(m); return; } go(step + 1); };

  async function send() {
    const m = check(3); if (m) { setLocal(m); return; }
    setState("sending"); setErrs({}); setMsg("");
    try {
      let touch: { utm?: object; referrer?: string } = {};
      try { touch = JSON.parse(sessionStorage.getItem(UTM_KEY) || "{}"); } catch { /* storage blocked */ }
      const payload = ({ ...v, business, utm: JSON.stringify(touch.utm ?? {}), referrer: (touch.referrer ?? "").slice(0, 500), quantity: qty, details: (garment ? `${clothing ? "Garment" : "Product"}: ${garment}. ` : "") + (isPL && (pl.text || pl.font || pl.ink || pl.place) ? `Private label: text "${pl.text || "n/a"}", style ${pl.font || "n/a"}, colour ${pl.ink || "n/a"}, placement ${pl.place || "n/a"}. ` : "") + v.details });
      let init: RequestInit;
      if (files.length) { const fd = new FormData(); Object.entries(payload).forEach(([k, val]) => fd.append(k, String(val))); files.forEach((f) => fd.append("files", f)); init = { method: "POST", body: fd }; }
      else init = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) };
      const res = await fetch("/api/quote", init);
      const json = await res.json();
      if (res.ok && json.ok) { track("quote_submit", { business, product_type: v.category, quantity: qty }); setState("ok"); setMsg("Request received. We reply with a quote or follow-up questions by email."); }
      else {
        setState("bad"); const f: Errs = json.fields ?? {}; setErrs(f); setMsg(json.error ?? "Something went wrong.");
        const bad = Object.keys(f).filter((k) => f[k]?.length).map((k) => FIELD_STEP[k] ?? 3);
        if (bad.length) go(Math.min(...bad));
      }
    } catch { setState("bad"); setMsg("Network error. Try again or email us directly."); }
  }
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (state === "sending") return; step < 3 ? next() : send(); };
  const reset = () => { setV(EMPTY); setState("idle"); setMsg(""); setStep(0); setDir(-1); setFiles([]); setFileErr(""); setPlOn(false); setPl({ text: "", font: "", ink: "", place: "" }); setGarment(""); };
  const addIdea = (t: string) => set("details", v.details.trim() ? `${v.details.trim().replace(/[,.]$/, "")}, ${t.toLowerCase()}` : t);
  const E = ({ k }: { k: string }) => (errs[k]?.[0] ? <span className="err" role="alert">{errs[k]![0]}</span> : null);

  const done = [!!v.category, qty > 0, v.details.trim().length >= 10, !!(v.name && v.email)];
  const sent = state === "ok";

  return (
    <div className="qwrap">
      <div className="qleft">
      {children}
      {/* live order sheet */}
      <aside className="qsheet-wrap" aria-label="Your order sheet, filling in as you answer">
        <div className={`qsheet ${sent ? "sent" : ""}`}>
          <span className="qhole" aria-hidden="true" />
          <p className="qsheet-h"><span>Order sheet</span><em>{sent ? "Sent" : "Draft"}</em></p>
          {[
            ["Line", garment ? `${v.category}, ${garment}` : v.category],
            ["Quantity", qty ? `${qty.toLocaleString()} pcs / style` : ""],
            ["Brief", v.details.trim().length > 92 ? `${v.details.trim().slice(0, 92)}…` : v.details.trim()],
            ["Brand", v.company],
            ["Contact", [v.name, v.email].filter(Boolean).join("  ·  ")],
          ].map(([k, val]) => (
            <div className="qrow" key={k}>
              <span className="qk">{k}</span>
              <span className={`qv ${val ? "has" : ""}`} key={val || "empty"}>{val || "—"}</span>
            </div>
          ))}
          <div className="qfoot">
            <p>First sample about <b>{sampleDays} days</b> after approval. Minimum <b>{minOrder}</b> pieces per style.</p>
            <ul aria-hidden="true">{done.map((d, i) => <li key={i} className={d ? "on" : ""} />)}</ul>
          </div>
          <span className={`qstamp ${sent ? "on" : ""}`} aria-hidden="true">{sent ? "Received" : "Draft"}</span>
        </div>
        <p className="qalt">Prefer email? <a href={`mailto:${email}`}>{email}</a></p>
      </aside>
      </div>

      {/* guided steps */}
      <form className="qcard" onSubmit={submit} noValidate>
        {sent ? (
          <div className="qdone">
            <span className="qcheck" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
            <h3>Request received</h3>
            <p role="status">{msg}</p>
            <ol className="qnext">
              <li><b>We read it</b><span>A person reviews every request.</span></li>
              <li><b>You get a reply</b><span>A quote or follow-up questions, by email.</span></li>
              <li><b>Sample in ~{sampleDays} days</b><span>Approved before any bulk run.</span></li>
            </ol>
            <button type="button" className="qghost" onClick={reset}>Send another request</button>
          </div>
        ) : (
          <>
            <ol className="qsteps" style={{ "--p": step / (STEPS.length - 1) } as React.CSSProperties}>
              {STEPS.map((s, i) => (
                <li key={s} className={i < step ? "done" : i === step ? "now" : ""}>
                  <button type="button" onClick={() => go(i)} disabled={i > step} aria-current={i === step ? "step" : undefined}><i>{i < step ? "✓" : i + 1}</i><span>{s}</span></button>
                </li>
              ))}
            </ol>

            <div className="qstage" ref={area}>
              <div className={`qpane ${dir > 0 ? "fwd" : "back"}`} key={step}>
                {step === 0 && (
                  <>
                    <h3>What are we making?</h3>
                    <div className="qopts" role="radiogroup" aria-label="Product line">
                      {CATS.map((c, i) => (
                        <button type="button" role="radio" aria-checked={v.category === c.v} key={c.v} className={`qopt ${v.category === c.v ? "on" : ""}`} onClick={() => { set("category", c.v); setGarment(""); if (!GARMENTS[c.v]) setTimeout(() => go(1), 350); }}>
                          {clothing ? <Icon i={i} /> : (
                            <svg viewBox="0 0 160 160" width="30" height="32" fill="none" stroke="currentColor" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{GLYPHS[b.categories[i]?.id ?? ""] ?? <path d="M40 80h.1M80 80h.1M120 80h.1" strokeWidth="18" />}</svg>
                          )}<span><b>{c.v}</b><small>{c.s}</small></span><i aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                    {GARMENTS[v.category] && (
                      <div className="qgar">
                        <p>{clothing ? "Which garment?" : "Which product?"}</p>
                        <div role="radiogroup" aria-label="Product">
                          {GARMENTS[v.category].map((g) => (
                            <button type="button" role="radio" aria-checked={garment === g} key={g} className={garment === g ? "on" : ""} onClick={() => { setGarment(g); setTimeout(() => go(1), 350); }}>{g}</button>
                          ))}
                        </div>
                      </div>
                    )}
                    <E k="category" />
                  </>
                )}
                {step === 1 && (
                  <>
                    <h3>How many per style?</h3>
                    <div className="qqty">
                      <button type="button" aria-label="Fewer" onClick={() => set("quantity", String(Math.max(0, qty - 50)))}>−</button>
                      <input aria-label="Quantity per style" name="quantity" type="number" min={1} inputMode="numeric" placeholder="0" value={v.quantity} onChange={(e) => set("quantity", e.target.value)} />
                      <button type="button" aria-label="More" onClick={() => set("quantity", String(qty + 50))}>+</button>
                    </div>
                    <div className="qchips">{QTY.map((n) => <button type="button" key={n} className={qty === n ? "on" : ""} onClick={() => set("quantity", String(n))}>{n.toLocaleString()}</button>)}</div>
                    <p className={`qhint ${qty > 0 && qty < minOrder ? "warn" : ""}`}>{qty > 0 && qty < minOrder ? `Our minimum is ${minOrder} pieces per style. Send it anyway and we will talk options.` : `Minimum order is ${minOrder} pieces per style.`}</p>
                    <E k="quantity" />
                    <div className="qfields qprice">
                      <label><span>Target price per piece, USD <small>(optional)</small></span><input name="targetPrice" type="number" min={0} step="0.01" inputMode="decimal" value={v.targetPrice} onChange={(e) => set("targetPrice", e.target.value)} aria-invalid={!!errs.targetPrice} /><E k="targetPrice" /></label>
                    </div>
                  </>
                )}
                {step === 2 && (
                  <>
                    <h3>Tell us about it</h3>
                    <textarea aria-label="What do you need made?" name="details" rows={4} placeholder={clothing ? "Garment type, fabric, colours, print or embroidery, target delivery date" : "Product, material, size, finish, packaging, target delivery date"} value={v.details} onChange={(e) => set("details", e.target.value)} />
                    <div className="qchips" aria-label="Quick add">{IDEAS.map((t) => <button type="button" key={t} onClick={() => addIdea(t)}>+ {t}</button>)}</div>
                    <E k="details" />
                    <label className="qpltog">
                      <input type="checkbox" checked={plOn} onChange={(e) => setPlOn(e.target.checked)} />
                      <span><b>Make it under my own label</b><small>Private label: add your brand text, style and colour</small></span>
                    </label>
                    {isPL && (
                      <fieldset className="qpl">
                        <legend>Your label</legend>
                        <label>Brand or label text
                          <input name="labelText" maxLength={60} placeholder="e.g. NORTHSTAR" value={pl.text} onChange={(e) => setPl({ ...pl, text: e.target.value })} />
                        </label>
                        <div className="qplrow">
                          <p>Text style</p>
                          <div role="radiogroup" aria-label="Text style">
                            {FONTS.map(([n, f]) => <button type="button" role="radio" aria-checked={pl.font === n} key={n} className={pl.font === n ? "on" : ""} style={{ font: f }} onClick={() => setPl({ ...pl, font: n })}>{pl.text || n}</button>)}
                          </div>
                        </div>
                        <div className="qplrow">
                          <p>Logo and text colour{pl.ink ? `: ${pl.ink}` : ""}</p>
                          <div className="qpink" role="radiogroup" aria-label="Logo and text colour">
                            {INK.map(([n, h]) => <button type="button" role="radio" aria-checked={pl.ink === n} aria-label={n} title={n} key={n} className={pl.ink === n ? "on" : ""} style={{ background: h }} onClick={() => setPl({ ...pl, ink: n })} />)}
                          </div>
                        </div>
                        <div className="qplrow">
                          <p>Placement</p>
                          <div role="radiogroup" aria-label="Placement">
                            {PLACE.map((n) => <button type="button" role="radio" aria-checked={pl.place === n} key={n} className={pl.place === n ? "on" : ""} onClick={() => setPl({ ...pl, place: n })}>{n}</button>)}
                          </div>
                        </div>
                        <p className="qplnote">Email your logo file to us after sending. We confirm every detail on the sample.</p>
                      </fieldset>
                    )}
                    <div className="qup">
                      <p>Upload your requirements <small>logo, tech pack, reference photos. PNG, JPG, WEBP, SVG or PDF, up to 5 files, 5 MB each</small></p>
                      <label className="qupbtn">
                        <input type="file" name="files" multiple accept=".png,.jpg,.jpeg,.webp,.svg,.pdf" onChange={(e) => {
                          const list = Array.from(e.target.files ?? []);
                          const all = [...files, ...list].slice(0, 5);
                          const bad = all.find((f) => f.size > 5 * 1024 * 1024);
                          setFileErr(bad ? `${bad.name} is over 5 MB.` : list.length + files.length > 5 ? "Only the first 5 files are kept." : "");
                          setFiles(all.filter((f) => f.size <= 5 * 1024 * 1024)); e.target.value = "";
                        }} />
                        + Add files
                      </label>
                      {files.length > 0 && (
                        <ul>{files.map((f, k) => <li key={f.name + k}><span>{f.name}</span><small>{Math.max(1, Math.round(f.size / 1024))} KB</small><button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, m) => m !== k))}>×</button></li>)}</ul>
                      )}
                      {fileErr && <span className="err" role="alert">{fileErr}</span>}
                    </div>
                  </>
                )}
                {step === 3 && (
                  <>
                    <h3>Where do we reply?</h3>
                    <div className="qfields">
                      <label>Your name<input name="name" autoComplete="name" value={v.name} onChange={(e) => set("name", e.target.value)} aria-invalid={!!errs.name} /><E k="name" /></label>
                      <label>Company or brand<input name="company" autoComplete="organization" value={v.company} onChange={(e) => set("company", e.target.value)} aria-invalid={!!errs.company} /><E k="company" /></label>
                      <label>Business email<input name="email" type="email" autoComplete="email" value={v.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!errs.email} /><E k="email" /></label>
                      <label><span>Phone or WhatsApp <small>(optional)</small></span><input name="phone" type="tel" autoComplete="tel" value={v.phone} onChange={(e) => set("phone", e.target.value)} /></label>
                      <label>Country<select name="country" autoComplete="country-name" value={v.country} onChange={(e) => set("country", e.target.value)} aria-invalid={!!errs.country}><option value="">Choose…</option>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</select><E k="country" /></label>
                      <label><span>Company website <small>(optional)</small></span><input name="companyWebsite" autoComplete="url" placeholder="brand.com" value={v.companyWebsite} onChange={(e) => set("companyWebsite", e.target.value)} aria-invalid={!!errs.companyWebsite} /><E k="companyWebsite" /></label>
                    </div>
                    <div className="hp" aria-hidden="true"><label>Fax<input name="fax" tabIndex={-1} autoComplete="off" value={v.fax} onChange={(e) => set("fax", e.target.value)} /></label></div>
                  </>
                )}
              </div>
            </div>

            {(local || (state === "bad" && msg)) && <p className="form-msg bad" role="alert">{local || msg}</p>}

            <div className="qnav">
              <button type="button" className="qghost" onClick={() => go(step - 1)} style={{ visibility: step === 0 ? "hidden" : "visible" }}>Back</button>
              <button className="btn btn-primary qgo" disabled={state === "sending"}>
                {step < 3 ? "Continue" : state === "sending" ? "Sending…" : "Send quote request"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
