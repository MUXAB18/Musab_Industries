"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "./shrink";

export default function Uploader({ businesses, initial }: { businesses: { slug: string; name: string }[]; initial: string }) {
  const [business, setBusiness] = useState(initial);
  const [state, setState] = useState<{ busy?: string; error?: string }>({});
  const router = useRouter();
  const add = async (files: File[]) => {
    for (const [i, file] of files.entries()) {
      setState({ busy: `Uploading ${i + 1} of ${files.length}…` });
      try { await upload(file, business); }
      catch (e) { setState({ error: e instanceof Error ? e.message : "Upload failed." }); router.refresh(); return; }
    }
    setState({});
    router.refresh();
  };
  return (
    <div className="a-form">
      <div className="a-row">
        <label>Category<select value={business} onChange={(e) => setBusiness(e.target.value)}>{businesses.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}</select></label>
        <label className="au-grow">Pictures (JPEG, PNG or WebP)<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={!!state.busy} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (f.length) void add(f); }} /></label>
      </div>
      <p className="a-muted" role="status">{state.busy ?? "Large pictures are resized in your browser before upload."}</p>
      {state.error && <p className="a-flash bad" role="alert">{state.error}</p>}
    </div>
  );
}
