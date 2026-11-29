"use client";
import { buildSchema, SCHEMA_TYPES, type Field, type SchemaBlock } from "@/lib/seo/types";

const move = <T,>(list: T[], i: number, by: number) => { const next = [...list]; const [x] = next.splice(i, 1); next.splice(i + by, 0, x); return next; };

function Inputs({ fields, value, onChange }: { fields: Field[]; value: Record<string, unknown>; onChange: (v: Record<string, unknown>) => void }) {
  return (
    <>
      {fields.map((f) => {
        const set = (x: unknown) => onChange({ ...value, [f.key]: x });
        if (f.kind === "rows") {
          const rows = (value[f.key] as Record<string, unknown>[] | undefined) ?? [];
          return (
            <fieldset key={f.key} className="a-set"><legend>{f.label}</legend>
              <ul className="sp-rows">{rows.map((r, i) => (
                <li key={i}><Inputs fields={f.of!} value={r} onChange={(v) => set(rows.map((x, k) => (k === i ? v : x)))} /><button type="button" className="sp-mini" onClick={() => set(rows.filter((_, k) => k !== i))}>Remove</button></li>
              ))}</ul>
              <button type="button" className="sp-mini" onClick={() => set([...rows, {}])}>Add a row</button>
            </fieldset>
          );
        }
        const text = String(value[f.key] ?? "");
        return <label key={f.key}>{f.label}{f.kind ? <textarea rows={f.kind === "lines" ? 3 : 2} value={text} onChange={(e) => set(e.target.value)} /> : <input value={text} onChange={(e) => set(e.target.value)} />}</label>;
      })}
    </>
  );
}

export default function SchemaEditor({ blocks, onChange, pageUrl }: { blocks: SchemaBlock[]; onChange: (b: SchemaBlock[]) => void; pageUrl: string }) {
  const set = (i: number, next: Partial<SchemaBlock>) => onChange(blocks.map((b, k) => (k === i ? { ...b, ...next } : b)));
  const add = (type: string) => onChange([...blocks, { id: Math.random().toString(36).slice(2, 10), type, enabled: true, fields: {}, raw: type === "custom" ? '{\n  "@context": "https://schema.org",\n  "@type": ""\n}' : null }]);
  return (
    <>
      {blocks.map((b, i) => {
        const type = SCHEMA_TYPES[b.type], built = buildSchema({ ...b, enabled: true });
        const raw = b.raw !== null || b.type === "custom";
        return (
          <div key={b.id} className={`sp-block ${b.enabled ? "" : "off"}`}>
            <header>
              <b>{type.label}</b>
              <button type="button" className="sp-mini" disabled={i === 0} onClick={() => onChange(move(blocks, i, -1))}>Up</button>
              <button type="button" className="sp-mini" disabled={i === blocks.length - 1} onClick={() => onChange(move(blocks, i, 1))}>Down</button>
              <button type="button" className="sp-mini" onClick={() => set(i, { enabled: !b.enabled })}>{b.enabled ? "Switch off" : "Switch on"}</button>
              {b.type !== "custom" && <button type="button" className="sp-mini" onClick={() => { if (!raw) set(i, { raw: JSON.stringify(built ?? { "@context": "https://schema.org" }, null, 2) }); else if (window.confirm("Go back to the form? Changes made in the JSON are dropped.")) set(i, { raw: null }); }}>{raw ? "Edit as form" : "Edit as JSON"}</button>}
              <button type="button" className="sp-mini" onClick={() => window.confirm(`Remove this ${type.label} block?`) && onChange(blocks.filter((_, k) => k !== i))}>Remove</button>
            </header>
            {type.note && <p className="a-flash">{type.note}</p>}
            {raw ? <textarea className="sp-code" rows={10} aria-label={`${type.label} JSON`} spellCheck={false} value={b.raw ?? ""} onChange={(e) => set(i, { raw: e.target.value })} /> : <Inputs fields={type.fields} value={b.fields} onChange={(fields) => set(i, { fields })} />}
            {!built && <p className="a-muted">{raw ? "This is not valid JSON yet, so it will not be added to the page." : "Fill in the fields. An empty block is not added to the page."}</p>}
          </div>
        );
      })}
      <label>Add a structured data block<select value="" onChange={(e) => add(e.target.value)}><option value="" disabled>Choose a type</option>{Object.entries(SCHEMA_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
      <p className="a-muted">Test the saved page with the <a href={`https://validator.schema.org/#url=${encodeURIComponent(pageUrl)}`} target="_blank" rel="noreferrer">Schema validator</a> or <a href={`https://search.google.com/test/rich-results?url=${encodeURIComponent(pageUrl)}`} target="_blank" rel="noreferrer">Google Rich Results</a>. Both need the page to be online.</p>
    </>
  );
}
