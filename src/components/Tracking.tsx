"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { businessFromPath, type Slug } from "@/config/businesses";
import { conversion, loadTags, type Custom, type Trackers } from "@/components/seo/load-tags";

declare global { interface Window { dataLayer?: Record<string, unknown>[] } }
export const track = (event: string, data: Record<string, unknown> = {}) => {
  (window.dataLayer ??= []).push({ event, ...data });
  window.dispatchEvent(new CustomEvent("mci:track", { detail: event }));
};

const CONSENT = "mci_consent";
export const UTM_KEY = "mci_touch";

/** First-touch source, consent banner, Google Tag Manager, the SEO panel's tags and click events. */
export type Area = Slug | "group";
const areaHere = (): Area => businessFromPath(window.location.host, window.location.pathname) ?? "group";

export default function Tracking({ gtm, trackers, custom }: { gtm: Record<Area, string>; trackers: Trackers; custom: Custom }) {
  const path = usePathname();
  const quiet = path.startsWith("/admin") || path.startsWith("/automation") || path.startsWith("/seopanel") || path.startsWith("/unsubscribe");
  const [ask, setAsk] = useState(false);
  const anything = Object.values(trackers).some(Boolean) || !!custom.head || !!custom.body;

  useEffect(() => {
    if (quiet) return;
    try {
      if (!sessionStorage.getItem(UTM_KEY)) {
        const utm = Object.fromEntries([...new URLSearchParams(location.search)].filter(([k]) => k.startsWith("utm_")));
        const referrer = document.referrer && new URL(document.referrer).host !== location.host ? document.referrer : "";
        sessionStorage.setItem(UTM_KEY, JSON.stringify({ utm, referrer }));
      }
    } catch { /* storage blocked */ }
    const click = (e: MouseEvent) => {
      const href = (e.target as Element).closest?.("a")?.getAttribute("href") ?? "";
      if (href.startsWith("mailto:")) track("email_click", { business: areaHere() });
      else if (/(wa\.me|api\.whatsapp\.com)/.test(href)) track("whatsapp_click", { business: areaHere() });
    };
    document.addEventListener("click", click);
    const sent = (e: Event) => { if ((e as CustomEvent).detail === "quote_submit") conversion(trackers); };
    window.addEventListener("mci:track", sent);
    let choice: string | null = null;
    try { choice = localStorage.getItem(CONSENT); } catch { /* storage blocked */ }
    const area = areaHere();
    if (gtm[area] || anything) {
      if (choice === "yes") { if (gtm[area]) loadGtm(gtm[area], area); loadTags(trackers, custom); }
      else if (!choice) setAsk(true);
    }
    return () => { document.removeEventListener("click", click); window.removeEventListener("mci:track", sent); };
  }, [quiet, gtm, trackers, custom, anything]);

  const answer = (yes: boolean) => {
    try { localStorage.setItem(CONSENT, yes ? "yes" : "no"); } catch { /* storage blocked */ }
    setAsk(false);
    const area = areaHere();
    if (yes) { loadGtm(gtm[area], area); loadTags(trackers, custom); }
  };
  if (quiet || !ask) return null;
  return (
    <div className="consent" role="dialog" aria-label="Analytics cookies">
      <p>May we use analytics cookies to see which pages help buyers? Nothing is loaded unless you accept.</p>
      <div><button type="button" onClick={() => answer(false)}>Decline</button><button type="button" className="yes" onClick={() => answer(true)}>Accept</button></div>
    </div>
  );
}

function loadGtm(id: string, business: Area) {
  if (!/^GTM-[A-Z0-9]+$/.test(id) || document.getElementById("gtm-js")) return;
  track("gtm.js", { "gtm.start": Date.now(), business });
  const s = document.createElement("script");
  s.id = "gtm-js"; s.async = true; s.src = `https://www.googletagmanager.com/gtm.js?id=${id}`;
  document.head.appendChild(s);
}
