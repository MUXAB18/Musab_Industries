"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { resetPage, savePage } from "@/app/seopanel/actions/pages";
import { buildSchema, FREQUENCIES, IMAGE_PREVIEW, LIMITS, type PageSeo, type Tag } from "@/lib/seo/types";
import RichText from "./RichText";
import SchemaEditor from "./SchemaEditor";
import { Checklist, Count, GooglePreview, SocialPreview } from "./Preview";
import { useSave } from "./useSave";

export type Picture = { src: string; alt: string; to: string; newAlt: string };
type Props = {
  path: string; url: string; seo: PageSeo; pictures: Picture[]; fetchError: string; builtIn: { id: string; json: string }[];
  defaults: { title: string; description: string; image: string; canonical: string; noindex: boolean; siteHidden: boolean };
};
const TABS = ["Search result", "Social sharing", "Schema", "Indexing and robots", "Images", "Extra content", "Sitemap and notes"] as const;

export default function PageEditor(props: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Search result");
  const [seo, setSeo] = useState(props.seo);
  const [pictures, setPictures] = useState(props.pictures);
  const [saved, setSaved] = useState(JSON.stringify([props.seo, props.pictures]));
  const dirty = JSON.stringify([seo, pictures]) !== saved;
  const picturesChanged = JSON.stringify(pictures) !== JSON.stringify(props.pictures);
  const { message, busy, submit } = useSave(dirty,
    () => savePage(props.path, JSON.stringify(seo), picturesChanged ? JSON.stringify(pictures.map((p) => ({ src: p.src, to: p.to.trim(), alt: p.newAlt, was: p.alt }))) : null),
    () => { setSaved(JSON.stringify([seo, pictures])); router.refresh(); });
  const set = <K extends keyof PageSeo>(k: K, v: PageSeo[K]) => setSeo((s) => ({ ...s, [k]: v }));
  const sub = <K extends "og" | "article" | "x" | "robots" | "sitemap">(k: K, field: keyof PageSeo[K], v: unknown) => setSeo((s) => ({ ...s, [k]: { ...s[k], [field]: v } }));
  const text = (label: string, value: string, onChange: (v: string) => void, placeholder = "", type = "text") => <label>{label}<input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /></label>;
  const long = (label: string, value: string, onChange: (v: string) => void, placeholder = "") => <label>{label}<textarea rows={3} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /></label>;

  const d = props.defaults;
  const title = seo.title || d.title, description = seo.description || d.description, image = seo.og.image || d.image;
  const noindex = d.siteHidden || seo.robots.noindex || d.noindex;
  const schemaCount = props.builtIn.filter((b) => !seo.hiddenSchema.includes(b.id)).length + seo.schema.filter((b) => buildSchema(b)).length;
  const scored = { path: props.path, title, description, focus: seo.focus, image, indexable: !noindex, schema: schemaCount };
  const rows = <T,>(list: T[], i: number, next: Partial<T>) => list.map((x, k) => (k === i ? { ...x, ...next } : x));

  return (
    <>
      <div className="a-tabs" role="tablist" aria-label="Settings for this page">{TABS.map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t}</button>)}</div>
      <div className="sp-split">
        <div>
          <section className="a-card" role="tabpanel" aria-label={tab}>
            {tab === "Search result" && <>
              {text("Meta title", seo.title, (v) => set("title", v), d.title)}
              <Count value={title} {...LIMITS.title} />
              {long("Meta description", seo.description, (v) => set("description", v), d.description)}
              <Count value={description} {...LIMITS.description} />
              {text("Focus keyword", seo.focus, (v) => set("focus", v), "The search you want this page to appear for")}
              {text("Other keywords, separated by commas", seo.keywords, (v) => set("keywords", v))}
              {text("Canonical URL (empty uses this page)", seo.canonical, (v) => set("canonical", v), d.canonical)}
              <fieldset className="a-set"><legend>Other languages (hreflang)</legend>
                <ul className="sp-rows">{seo.hreflang.map((h, i) => <li key={i}>{text("Language code", h.lang, (v) => set("hreflang", rows(seo.hreflang, i, { lang: v })), "de or de-DE or x-default")}{text("Address", h.url, (v) => set("hreflang", rows(seo.hreflang, i, { url: v })), "https://")}<button type="button" className="sp-mini" onClick={() => set("hreflang", seo.hreflang.filter((_, k) => k !== i))}>Remove</button></li>)}</ul>
                <button type="button" className="sp-mini" onClick={() => set("hreflang", [...seo.hreflang, { lang: "", url: "" }])}>Add a language</button>
                <p className="a-muted">Only for translated copies of this page. A line with a missing or wrong code is not saved.</p>
              </fieldset>
            </>}
            {tab === "Social sharing" && <>
              <h2>Facebook, LinkedIn and WhatsApp (Open Graph)</h2>
              {text("Share title", seo.og.title, (v) => sub("og", "title", v), title)}
              {long("Share description", seo.og.description, (v) => sub("og", "description", v), description)}
              {text("Share picture address", seo.og.image, (v) => sub("og", "image", v), d.image || "/api/seo-media/… or https://")}
              {text("Picture description", seo.og.alt, (v) => sub("og", "alt", v))}
              <label>Type<select value={seo.og.type} onChange={(e) => sub("og", "type", e.target.value)}><option value="">Automatic</option><option value="website">Website</option><option value="article">Article</option></select></label>
              <h2>Article details</h2>
              <p className="a-muted">Sent only when the type is article.</p>
              <div className="a-row">{text("Published", seo.article.published, (v) => sub("article", "published", v), "", "date")}{text("Changed", seo.article.modified, (v) => sub("article", "modified", v), "", "date")}</div>
              <div className="a-row">{text("Author", seo.article.author, (v) => sub("article", "author", v))}{text("Section", seo.article.section, (v) => sub("article", "section", v))}</div>
              <h2>Pinterest</h2>
              {text("Pinterest picture address (offered as a second picture)", seo.pinterest, (v) => set("pinterest", v))}
              <h2>X card</h2>
              <label>Card<select value={seo.x.card} onChange={(e) => sub("x", "card", e.target.value)}><option value="">Automatic</option><option value="summary">Small picture</option><option value="summary_large_image">Large picture</option></select></label>
              {text("X title", seo.x.title, (v) => sub("x", "title", v), seo.og.title || title)}
              {long("X description", seo.x.description, (v) => sub("x", "description", v), seo.og.description || description)}
              {text("X picture address", seo.x.image, (v) => sub("x", "image", v), image)}
            </>}
            {tab === "Schema" && <>
              <h2>Built into this page</h2>
              {props.builtIn.length === 0 && <p className="a-muted">This page has no built-in structured data.</p>}
              {props.builtIn.map((b) => {
                const off = seo.hiddenSchema.includes(b.id);
                return (
                  <div key={b.id} className={`sp-block ${off ? "off" : ""}`}>
                    <header><b>{b.id[0].toUpperCase() + b.id.slice(1)}</b><button type="button" className="sp-mini" onClick={() => set("hiddenSchema", off ? seo.hiddenSchema.filter((x) => x !== b.id) : [...seo.hiddenSchema, b.id])}>{off ? "Restore" : "Remove"}</button></header>
                    {b.json ? <details><summary>View</summary><pre className="a-pre">{b.json}</pre></details> : <p className="a-muted">{off ? "Removed from the page." : "Open the page once to view it here."}</p>}
                  </div>
                );
              })}
              <h2>Your blocks</h2>
              <SchemaEditor blocks={seo.schema} onChange={(v) => set("schema", v)} pageUrl={props.url} />
            </>}
            {tab === "Indexing and robots" && <>
              {d.siteHidden && <p className="a-flash bad">The whole website is hidden, so this page is too.</p>}
              {d.noindex && <p className="a-flash">This blog post is marked “hide from search” in the Blog Manager.</p>}
              {([["noindex", "Hide this page from search results (noindex)"], ["nofollow", "Do not follow the links on this page (nofollow)"], ["noarchive", "No cached copy (noarchive)"], ["nosnippet", "No text snippet (nosnippet)"]] as const).map(([k, label]) => <label key={k} className="a-check"><input type="checkbox" checked={seo.robots[k]} onChange={(e) => sub("robots", k, e.target.checked)} /> {label}</label>)}
              <div className="a-row">
                {text("Longest snippet, in characters (-1 for no limit)", seo.robots.maxSnippet, (v) => sub("robots", "maxSnippet", v), "", "number")}
                <label>Largest picture preview<select value={seo.robots.maxImagePreview} onChange={(e) => sub("robots", "maxImagePreview", e.target.value)}>{IMAGE_PREVIEW.map((v) => <option key={v} value={v}>{v || "Default"}</option>)}</select></label>
              </div>
            </>}
            {tab === "Images" && <>
              <p className="a-flash">Picture changes are applied in the visitor’s browser after the page loads. They are not in the page source, so do not rely on them for search engines.</p>
              {props.fetchError && <p className="a-flash bad">{props.fetchError}</p>}
              <ul className="sp-images">{pictures.map((p, i) => (
                <li key={p.src}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.to || p.src} alt="" loading="lazy" />
                  <div>
                    <small>{p.src}</small>
                    {text("Description (alt text)", p.newAlt, (v) => setPictures(rows(pictures, i, { newAlt: v })))}
                    {text("Replace with the picture at", p.to, (v) => setPictures(rows(pictures, i, { to: v })), "Leave empty to keep this picture")}
                  </div>
                </li>
              ))}</ul>
              {!pictures.length && !props.fetchError && <p className="a-muted">This page has no pictures.</p>}
            </>}
            {tab === "Extra content" && <>
              <p className="a-muted">Shown on the page just above the footer.</p>
              <RichText label="Extra content" value={seo.extra} onChange={(v) => set("extra", v)} />
              <h2>Custom meta tags</h2>
              <MetaRows tags={seo.meta} onChange={(v) => set("meta", v)} />
            </>}
            {tab === "Sitemap and notes" && <>
              <label className="a-check"><input type="checkbox" checked={!seo.sitemap.exclude} onChange={(e) => sub("sitemap", "exclude", !e.target.checked)} /> Include in sitemap.xml</label>
              <div className="a-row">
                <label>Priority<select value={seo.sitemap.priority} onChange={(e) => sub("sitemap", "priority", e.target.value)}><option value="">Automatic</option>{["1.0", "0.9", "0.8", "0.7", "0.6", "0.5", "0.4", "0.3", "0.2", "0.1"].map((v) => <option key={v}>{v}</option>)}</select></label>
                <label>Change frequency<select value={seo.sitemap.frequency} onChange={(e) => sub("sitemap", "frequency", e.target.value)}><option value="">Automatic</option>{FREQUENCIES.map((v) => <option key={v}>{v}</option>)}</select></label>
              </div>
              {long("Notes for the team (never shown on the website)", seo.notes, (v) => set("notes", v))}
            </>}
          </section>
          <div className="sp-save">
            <p className={message && !message.ok ? "bad" : ""} role="status">{busy ? "Saving…" : dirty ? "Unsaved changes." : message?.message ?? "Saved."}{dirty && message && !message.ok ? ` ${message.message}` : ""}</p>
            <button type="button" className="a-btn" disabled={!dirty || busy} onClick={() => submit()}>Save (⌘S)</button>
            {dirty && <button type="button" className="a-btn ghost" onClick={() => { const [s, p] = JSON.parse(saved); setSeo(s); setPictures(p); }}>Discard</button>}
            <button type="button" className="a-btn danger" disabled={busy} onClick={() => window.confirm("Put this page back to its built-in values?") && submit(() => resetPage(props.path), () => window.location.reload())}>Reset page</button>
          </div>
        </div>
        <div className="sp-aside">
          <section className="a-card"><Checklist page={scored} />
            <div className="a-row"><Link className="a-btn ghost" href={`/seopanel/analyzer?path=${encodeURIComponent(props.path)}`}>Analyze the live page</Link><a className="a-btn ghost" href={props.path} target="_blank" rel="noreferrer">View page</a></div>
          </section>
          <section className="a-card"><h2>Google preview</h2><GooglePreview url={seo.canonical || props.url} title={title} description={description} /><h2>Share preview</h2><SocialPreview url={props.url} title={seo.og.title || title} description={seo.og.description || description} image={image} /></section>
        </div>
      </div>
    </>
  );
}

export function MetaRows({ tags, onChange }: { tags: Tag[]; onChange: (t: Tag[]) => void }) {
  const set = (i: number, next: Partial<Tag>) => onChange(tags.map((t, k) => (k === i ? { ...t, ...next } : t)));
  return (
    <>
      <ul className="sp-rows">{tags.map((t, i) => (
        <li key={i}>
          <label>Kind<select value={t.attr} onChange={(e) => set(i, { attr: e.target.value as Tag["attr"] })}><option value="name">name</option><option value="property">property</option></select></label>
          <label>Name<input value={t.key} onChange={(e) => set(i, { key: e.target.value })} placeholder="e.g. author" /></label>
          <label>Content<input value={t.content} onChange={(e) => set(i, { content: e.target.value })} /></label>
          <button type="button" className="sp-mini" onClick={() => onChange(tags.filter((_, k) => k !== i))}>Remove</button>
        </li>
      ))}</ul>
      <button type="button" className="sp-mini" onClick={() => onChange([...tags, { attr: "name", key: "", content: "" }])}>Add a meta tag</button>
    </>
  );
}
