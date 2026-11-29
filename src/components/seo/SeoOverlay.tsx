"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { businessFromHost } from "@/config/businesses";
import type { Edit } from "@/lib/seo/site-types";
import { applyEdits } from "./apply-edits";

/** Changes made in the SEO panel's Content, Text and Page Links screens, applied after the page loads. */
export default function SeoOverlay({ edits }: { edits: Edit[] }) {
  const path = usePathname();
  // The panel previews unsaved changes by sending them to the page it shows in a frame.
  const [preview, setPreview] = useState<Edit[] | null>(null);
  useEffect(() => {
    const listen = (e: MessageEvent) => { if (e.origin === location.origin && e.source === window.parent && e.data?.type === "seo-preview") setPreview(e.data.edits as Edit[]); };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, []);
  useEffect(() => {
    if (/^\/(admin|automation|seopanel)(\/|$)/.test(path) || new URLSearchParams(location.search).get("seo-edits") === "off") return;
    const own = businessFromHost(location.host), here = own ? `/${own}${path === "/" ? "" : path}` : path;
    const mine = (preview ?? edits).filter((e) => e.path === "*" || e.path === here);
    if (!mine.length) return;
    let undo = () => {}, timer = 0;
    const observer = new MutationObserver(() => { window.clearTimeout(timer); timer = window.setTimeout(run, 120); });
    function run() {
      observer.disconnect();
      undo();
      undo = applyEdits(document, mine);
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
    // After the page has become interactive, so nothing is changed underneath React while it starts.
    timer = window.setTimeout(run, 60);
    return () => { window.clearTimeout(timer); observer.disconnect(); undo(); };
  }, [path, edits, preview]);
  return null;
}
