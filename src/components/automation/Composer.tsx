"use client";
import { startTransition, useActionState, useMemo, useRef, useState } from "react";
import { aiWrite, submitPost } from "@/app/admin/actions/social";
import { PLATFORM, isPlatform, platformLabel, problems, withLink } from "@/lib/social-platforms";
import { upload } from "./shrink";

export type ComposerAccount = { id: number; platform: string; name: string; manual: boolean };
export type ComposerMedia = { url: string; name: string; business: string; width: number; height: number };
export type ComposerValue = {
  id?: number; business: string; title: string; body: string; variants: Record<string, string>; media: string[]; addLink: boolean; accounts: number[];
  mode: "none" | "now" | "at" | "queue"; at: string;
};
type Props = {
  businesses: { slug: string; name: string; link: string | null; hashtags: string }[];
  slots: number;
  accounts: ComposerAccount[];
  library: ComposerMedia[];
  initial: ComposerValue;
  aiOn: boolean;
  canApprove: boolean;
};

export default function Composer({ businesses, slots, accounts, library, initial, aiOn, canApprove }: Props) {
  const [state, action, pending] = useActionState(submitPost, null);
  const [v, setV] = useState(initial);
  const [pictures, setPictures] = useState(library);
  const [tab, setTab] = useState("all");
  const [address, setAddress] = useState("");
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const usedAi = useRef(false);
  const set = <K extends keyof ComposerValue>(k: K, value: ComposerValue[K]) => setV((old) => ({ ...old, [k]: value }));

  const business = businesses.find((b) => b.slug === v.business) ?? businesses[0];
  const picked = accounts.filter((a) => v.accounts.includes(a.id));
  const platforms = [...new Set(picked.map((a) => a.platform))];
  const editing = platforms.includes(tab) ? tab : "all";
  const text = editing === "all" ? v.body : v.variants[editing] ?? "";
  const write = (value: string) => (editing === "all" ? set("body", value) : set("variants", { ...v.variants, [editing]: value }));

  const media = useMemo(() => v.media.map((url) => { const m = pictures.find((p) => p.url === url); return { url, width: m?.width, height: m?.height }; }), [v.media, pictures]);
  const linkOn = (platform: string) => (v.addLink && business.link ? `${business.link}?utm_source=${platform}&utm_medium=social&utm_campaign=content-${v.id ?? "new"}#quote` : null);
  const previews = platforms.map((platform) => {
    const body = v.variants[platform]?.trim() || v.body, link = linkOn(platform), full = withLink(platform, body, link);
    return { platform, full, length: full.length, issues: problems(platform, { text: body, link, media }), accounts: picked.filter((a) => a.platform === platform) };
  });

  const toggleMedia = (url: string) => set("media", v.media.includes(url) ? v.media.filter((m) => m !== url) : [...v.media, url]);
  const first = (url: string) => set("media", [url, ...v.media.filter((m) => m !== url)]);

  async function addFiles(files: File[]) {
    setNote("");
    for (const [i, file] of files.entries()) {
      setBusy(`Uploading ${i + 1} of ${files.length}…`);
      try {
        const m = await upload(file, v.business);
        setPictures((old) => [m, ...old]);
        setV((old) => ({ ...old, media: [...old.media, m.url] }));
      } catch (e) { setNote(e instanceof Error ? e.message : "Upload failed."); break; }
    }
    setBusy("");
  }
  async function draftWithAi() {
    const platform = editing === "all" ? platforms[0] ?? "facebook" : editing;
    if (text.trim() && !window.confirm("Replace the text in this box with a new AI draft?")) return;
    setBusy("Writing a draft…"); setNote("");
    const r = await aiWrite(v.business, platform, topic).catch(() => ({ error: "The draft did not arrive. Try again.", body: undefined, title: undefined }));
    setBusy("");
    if (r.error || !r.body) return setNote(r.error ?? "No draft came back.");
    usedAi.current = true;
    write(r.body);
    if (!v.title && r.title) set("title", r.title);
  }

  const approveLabel = v.mode === "now" ? "Approve and publish now" : v.mode === "at" ? "Approve and schedule" : v.mode === "queue" ? "Approve and add to queue" : "Approve";

  return (
    <form className="au-compose" onSubmit={(e) => {
      e.preventDefault();
      const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
      if (submitter?.value === "approve" && v.mode === "now" && !window.confirm(`Publish now to ${picked.length} account(s)? Connected accounts post to the live pages immediately.`)) return;
      const data = new FormData(e.currentTarget, submitter);
      startTransition(() => action(data));
    }}>
      <input type="hidden" name="id" value={v.id ?? ""} />
      <input type="hidden" name="business" value={v.business} />
      <input type="hidden" name="media" value={JSON.stringify(v.media)} />
      <input type="hidden" name="body" value={v.body} />
      {Object.entries(v.variants).map(([k, value]) => <input key={k} type="hidden" name={`variant:${k}`} value={value} />)}
      <input type="hidden" name="ai" value={usedAi.current ? "1" : ""} />

      <div className="au-fields">
        <section className="a-card">
          <h2>What and where</h2>
          <div className="a-row">
            <label>Category<select value={v.business} disabled={!!v.id} onChange={(e) => set("business", e.target.value)}>{businesses.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}</select></label>
            <label>Internal name (optional)<input name="title" value={v.title} onChange={(e) => set("title", e.target.value)} maxLength={200} placeholder="Only you see this" /></label>
          </div>
          {accounts.length === 0 ? <p className="a-flash">No social accounts yet. <a href="/automation/accounts">Add them under Accounts</a>. You can save a draft without one.</p> : (
            <fieldset className="au-checks"><legend>Post on</legend>
              {accounts.map((a) => (
                <label key={a.id} className="a-check">
                  <input type="checkbox" name="account" value={a.id} checked={v.accounts.includes(a.id)} onChange={(e) => set("accounts", e.target.checked ? [...v.accounts, a.id] : v.accounts.filter((x) => x !== a.id))} />
                  {platformLabel(a.platform)}: {a.name}{a.manual ? " (copy and paste)" : ""}
                </label>
              ))}
            </fieldset>
          )}
        </section>

        <section className="a-card">
          <h2>Text</h2>
          {platforms.length > 0 && (
            <div className="a-tabs small" role="tablist" aria-label="Wording for">
              {["all", ...platforms].map((p) => <button key={p} type="button" role="tab" aria-selected={editing === p} onClick={() => setTab(p)}>{p === "all" ? "Same for all" : platformLabel(p)}{p !== "all" && v.variants[p]?.trim() ? " (own wording)" : ""}</button>)}
            </div>
          )}
          <textarea aria-label={editing === "all" ? "Post text" : `Text for ${platformLabel(editing)}`} rows={9} value={text} onChange={(e) => write(e.target.value)}
            placeholder={editing === "all" ? "What do you want to tell buyers?" : `Leave empty to use the shared text on ${platformLabel(editing)}.`} />
          <div className="a-row">
            {editing !== "all" && !text && <button type="button" className="a-btn ghost" onClick={() => write(v.body)}>Start from the shared text</button>}
            {editing !== "all" && !!text && <button type="button" className="a-btn ghost" onClick={() => write("")}>Use the shared text</button>}
            {business.hashtags && <button type="button" className="a-btn ghost" onClick={() => write(`${(text || (editing === "all" ? "" : v.body)).trimEnd()}\n\n${business.hashtags}`)}>Add saved hashtags</button>}
          </div>
          <label className="a-check"><input type="checkbox" name="addLink" checked={v.addLink} onChange={(e) => set("addLink", e.target.checked)} /> Add a tracked link, so enquiries are counted against this post</label>
          {v.addLink && !business.link && <p className="a-muted">This copy of the site has no public address, so no link is added here. On the live site it is.</p>}
          {aiOn ? (
            <div className="a-row">
              <label className="au-grow">Topic for an AI draft<input value={topic} onChange={(e) => setTopic(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} placeholder="e.g. full grain bifold wallets for private label" /></label>
              <button type="button" className="a-btn ghost" disabled={!!busy} onClick={draftWithAi}>Write with AI</button>
            </div>
          ) : <p className="a-muted">AI drafting turns on when ANTHROPIC_API_KEY is set.</p>}
        </section>

        <section className="a-card">
          <h2>Pictures</h2>
          {v.media.length > 0 ? (
            <ul className="au-chosen">
              {v.media.map((url, i) => (
                <li key={url}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={`Chosen picture ${i + 1}`} />
                  <div>{i > 0 ? <button type="button" onClick={() => first(url)}>Make first</button> : <span>First</span>}<button type="button" onClick={() => toggleMedia(url)}>Remove</button></div>
                </li>
              ))}
            </ul>
          ) : <p className="a-muted">No pictures. Instagram needs at least one.</p>}
          <label>Upload<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={!!busy} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (f.length) void addFiles(f); }} /></label>
          <details><summary>Choose from the library ({pictures.length})</summary>
            <ul className="au-library">
              {/* Pictures of the chosen category come first. */}
              {[...pictures].sort((a, b) => Number(b.business === v.business) - Number(a.business === v.business)).map((p) => (
                <li key={p.url}><button type="button" aria-pressed={v.media.includes(p.url)} onClick={() => toggleMedia(p.url)} title={p.name}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={p.name} loading="lazy" />
                </button></li>
              ))}
            </ul>
            {!pictures.length && <p className="a-muted">Nothing uploaded yet.</p>}
          </details>
          <div className="a-row">
            <label className="au-grow">Or a public picture address<input value={address} onChange={(e) => setAddress(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} placeholder="https://" /></label>
            <button type="button" className="a-btn ghost" onClick={() => { const u = address.trim(); if (!/^https:\/\/\S+$/.test(u)) return setNote("The picture address must start with https://"); if (!v.media.includes(u)) set("media", [...v.media, u]); setAddress(""); setNote(""); }}>Add address</button>
          </div>
        </section>

        <section className="a-card">
          <h2>When</h2>
          <fieldset className="au-checks"><legend>After approval</legend>
            {([["none", "Decide later"], ["now", "Publish straight away"], ["at", "At a set time"], ["queue", `Next free posting time${slots ? "" : " (none set yet: add them on the Queue page)"}`]] as const).map(([mode, label]) => (
              <label key={mode} className="a-check"><input type="radio" name="mode" value={mode} checked={v.mode === mode} onChange={() => set("mode", mode)} /> {label}</label>
            ))}
          </fieldset>
          {v.mode === "at" && <label>Date and time, Pakistan time<input type="datetime-local" name="at" value={v.at} onChange={(e) => set("at", e.target.value)} required /></label>}
        </section>
      </div>

      <aside className="au-side">
        <section className="a-card">
          <h2>Preview</h2>
          {previews.length === 0 && <p className="a-muted">Tick an account to see how the post will look there.</p>}
          {previews.map((p) => (
            <article key={p.platform} className="au-preview">
              <header><b>{platformLabel(p.platform)}</b><span className="a-muted">{p.accounts.map((a) => a.name).join(", ")}</span><em className={isPlatform(p.platform) && p.length > PLATFORM[p.platform].maxText ? "bad" : ""}>{p.length.toLocaleString("en-GB")} / {isPlatform(p.platform) ? PLATFORM[p.platform].maxText.toLocaleString("en-GB") : "-"}</em></header>
              {v.media.length > 0 && <div className="au-frame">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={v.media[0]} alt="" />{v.media.length > 1 && <span>+{v.media.length - 1}</span>}
              </div>}
              <p>{p.full || <span className="a-muted">No text yet.</span>}</p>
              {p.issues.length > 0 && <ul className="au-issues">{p.issues.map((i) => <li key={i}>{i}</li>)}</ul>}
            </article>
          ))}
        </section>
        <div className="au-submit">
          {(busy || note) && <p className={`a-flash ${note ? "bad" : ""}`} role={note ? "alert" : "status"}>{note || busy}</p>}
          {state?.error && <p className="a-flash bad" role="alert">{state.error}</p>}
          {canApprove ? <button className="a-btn" name="intent" value="approve" disabled={pending || !!busy}>{pending ? "Working…" : approveLabel}</button>
            : <button className="a-btn" name="intent" value="review" disabled={pending || !!busy}>{pending ? "Working…" : "Send for approval"}</button>}
          <button className="a-btn ghost" name="intent" value="draft" disabled={pending || !!busy}>Save draft</button>
        </div>
      </aside>
    </form>
  );
}
