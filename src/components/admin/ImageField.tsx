"use client";
import { useState } from "react";
import { upload } from "@/components/automation/shrink";

/** One product photo. It is shrunk in the browser, uploaded, and its address saved with the form. */
export default function ImageField({ business, initial, fallback }: { business: string; initial: string; fallback?: string }) {
  const [image, setImage] = useState(initial);
  const [state, setState] = useState<{ busy?: boolean; error?: string }>({});
  const shown = image || fallback;
  const add = async (file: File) => {
    setState({ busy: true });
    try { setImage((await upload(file, business)).url); setState({}); }
    catch (e) { setState({ error: e instanceof Error ? e.message : "Upload failed." }); }
  };
  return (
    <div className="a-photo">
      <input type="hidden" name="image" value={image} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {shown ? <img src={shown} alt="Product photo" /> : <span>No photo yet. The website shows a placeholder.</span>}
      <div>
        <label>{shown ? "Change the photo" : "Add a photo"} (JPEG, PNG or WebP)
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={state.busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void add(f); }} />
        </label>
        {image && <button type="button" className="a-btn ghost" onClick={() => setImage("")}>Remove this photo</button>}
        <p className="a-muted" role="status">{state.busy ? "Uploading…" : "Press save below to put a new photo on the website."}</p>
        {state.error && <p className="a-flash bad" role="alert">{state.error}</p>}
      </div>
    </div>
  );
}
