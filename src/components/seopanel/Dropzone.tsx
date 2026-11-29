"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MAX_MEDIA } from "@/lib/seo/media-types";

export default function Dropzone() {
  const router = useRouter();
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  async function add(files: File[]) {
    const bad: string[] = [];
    setErrors([]);
    for (const [i, file] of files.entries()) {
      setBusy(`Uploading ${i + 1} of ${files.length}…`);
      if (file.size > MAX_MEDIA) { bad.push(`${file.name} is over 10 MB.`); continue; }
      const body = new FormData(); body.set("file", file);
      const res = await fetch("/seopanel/api/media", { method: "POST", body }).catch(() => null);
      const json = await res?.json().catch(() => null);
      if (!json?.ok) bad.push(json?.error ?? `${file.name} did not upload. A hosting service may limit uploads to about 4 MB.`);
    }
    setBusy(""); setErrors(bad); router.refresh();
  }
  return (
    <div className={`sp-drop ${over ? "over" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (!busy) void add([...e.dataTransfer.files]); }}>
      <p><b>Drop pictures here</b> or choose them</p>
      <input type="file" aria-label="Choose pictures to upload" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple disabled={!!busy} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (f.length) void add(f); }} />
      <p className="a-muted" role="status">{busy || "JPG, PNG, WebP, GIF or AVIF, up to 10 MB each."}</p>
      {errors.map((e) => <p key={e} className="a-flash bad" role="alert">{e}</p>)}
    </div>
  );
}
