import Link from "next/link";
import { requireSeo } from "@/lib/seo/auth";
import { library } from "@/lib/seo/media";
import { readScan } from "@/lib/seo/store";
import { addMediaAddress, deleteSeoMedia, scanSite } from "../../actions/media";
import Dropzone from "@/components/seopanel/Dropzone";
import Copy from "@/components/admin/Copy";
import Submit from "@/components/admin/Submit";
import { Flash, Title, fmt } from "@/components/admin/ui";

const FILTERS = [["uploaded", "Uploaded"], ["all", "All"], ["website", "Website files"], ["unused", "Not used"]] as const;

export default async function Media({ searchParams }: { searchParams: Promise<{ show?: string; q?: string; msg?: string; error?: string }> }) {
  await requireSeo();
  const p = await searchParams, q = p.q ?? "", show = FILTERS.find(([v]) => v === p.show)?.[0] ?? "uploaded";
  const scan = await readScan(), items = await library(scan.used);
  const match = (v: string, m: (typeof items)[number]) => v === "all" || (v === "uploaded" ? m.kind !== "website" : v === "website" ? m.kind === "website" : m.used !== null && m.used.length === 0);
  const shown = items.filter((m) => match(show, m) && (!q || `${m.name} ${m.url}`.toLowerCase().includes(q.toLowerCase())));
  const back = `/seopanel/media?${new URLSearchParams({ show, ...(q ? { q } : {}) })}`;
  return (
    <>
      <Title actions={<form action={scanSite}><Submit className="a-btn ghost">Scan website</Submit></form>}>Media Library</Title>
      <Flash q={p} />
      <div className="a-cols">
        <section className="a-card"><h2>Upload</h2><Dropzone /></section>
        <section className="a-card"><h2>Add from a web address</h2>
          <form action={addMediaAddress} className="a-form"><input type="hidden" name="back" value={back} /><label>Picture address<input name="url" type="url" required placeholder="https://" /></label><label>Name (optional)<input name="name" /></label><Submit>Add</Submit></form>
          <p className="a-muted">The picture stays where it is; the library keeps its address.</p>
        </section>
      </div>
      <p className="a-muted">{scan.at ? `Last scan ${fmt(scan.at)}. Scan again after changing pages.` : "Press “Scan website” to see where each picture is used."}</p>
      <nav className="a-tabs small" aria-label="Filter">{FILTERS.map(([v, t]) => <Link key={v} href={`/seopanel/media?show=${v}`} aria-current={show === v ? "page" : undefined}>{t} ({items.filter((m) => match(v, m)).length})</Link>)}</nav>
      <form className="a-card a-filters" key={`${show}-${q}`}><input type="hidden" name="show" value={show} /><label className="a-grow">Search<input name="q" type="search" defaultValue={q} placeholder="Name or address" /></label><button className="a-btn">Search</button></form>
      <section className="a-card">
        {shown.length ? (
          <ul className="sp-media">{shown.slice(0, 240).map((m) => (
            <li key={m.url}>
              <a href={m.url} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={m.url} alt="" loading="lazy" /></a>
              <b title={m.url}>{m.name}</b>
              <span className="a-muted">{m.kind === "website" ? "Website file" : m.kind === "address" ? "Web address" : "Uploaded"}{m.size ? ` · ${Math.max(1, Math.round(m.size / 1024))} KB` : ""}</span>
              {m.used === null ? <span className="a-muted">Not scanned yet</span> : m.used.length ? <details><summary>Used in {m.used.length} place(s)</summary><ul className="a-plain a-muted a-break">{m.used.slice(0, 12).map((u) => <li key={u}>{u}</li>)}</ul></details> : <span className="a-muted">Not found in use</span>}
              <div><Copy text={m.url} name="Copy URL" />{m.id !== null && <form action={deleteSeoMedia}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="back" value={back} /><Submit className="a-btn danger" confirm={`Delete ${m.name}?`}>Delete</Submit></form>}</div>
            </li>
          ))}</ul>
        ) : <p className="a-muted">{show === "unused" && !scan.used ? "Scan the website first." : "No pictures here."}</p>}
        {shown.length > 240 && <p className="a-muted">Showing 240 of {shown.length}. Search to narrow the list.</p>}
      </section>
    </>
  );
}
