// Starts the tracking tools entered in the SEO panel. Called only after the visitor accepts analytics cookies.
/* eslint-disable @typescript-eslint/no-explicit-any */
export type Trackers = Partial<Record<"ga4" | "ads" | "adsLabel" | "meta" | "tiktok" | "linkedin" | "clarity" | "hotjar", string>>;
export type Custom = { head: string; body: string };

const script = (id: string, src: string | null, code = "") => {
  if (document.getElementById(id)) return;
  const s = document.createElement("script");
  s.id = id; s.async = true;
  if (src) s.src = src; else s.text = code;
  document.head.appendChild(s);
};

export function loadTags(t: Trackers, custom: Custom) {
  const w = window as any;
  if (t.ga4 || t.ads) {
    w.dataLayer ??= [];
    // gtag expects the arguments object itself, not an array.
    w.gtag ??= function gtag() { w.dataLayer.push(arguments); }; // eslint-disable-line prefer-rest-params
    if (!document.getElementById("seo-gtag")) {
      w.gtag("js", new Date());
      for (const id of [t.ga4, t.ads]) if (id) w.gtag("config", id);
      script("seo-gtag", `https://www.googletagmanager.com/gtag/js?id=${t.ga4 || t.ads}`);
    }
  }
  if (t.meta && !w.fbq) {
    const fbq: any = (...a: unknown[]) => (fbq.callMethod ? fbq.callMethod(...a) : fbq.queue.push(a));
    Object.assign(fbq, { push: fbq, loaded: true, version: "2.0", queue: [] });
    w.fbq = fbq; w._fbq = fbq;
    fbq("init", t.meta); fbq("track", "PageView");
    script("seo-meta", "https://connect.facebook.net/en_US/fbevents.js");
  }
  if (t.tiktok && !w.ttq) {
    const ttq: any = [];
    for (const m of ["page", "track", "identify"]) ttq[m] = (...a: unknown[]) => ttq.push([m, ...a]);
    ttq._i = { [t.tiktok]: [] }; ttq._t = { [t.tiktok]: +new Date() }; ttq._o = { [t.tiktok]: {} };
    w.TiktokAnalyticsObject = "ttq"; w.ttq = ttq; ttq.page();
    script("seo-tiktok", `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${t.tiktok}&lib=ttq`);
  }
  if (t.linkedin) {
    (w._linkedin_data_partner_ids ??= []).includes(t.linkedin) || w._linkedin_data_partner_ids.push(t.linkedin);
    w.lintrk ??= (a: unknown, b: unknown) => (w.lintrk.q ??= []).push([a, b]);
    script("seo-linkedin", "https://snap.licdn.com/li.lms-analytics/insight.min.js");
  }
  if (t.clarity) {
    w.clarity ??= (...a: unknown[]) => (w.clarity.q ??= []).push(a);
    script("seo-clarity", `https://www.clarity.ms/tag/${t.clarity}`);
  }
  if (t.hotjar && !w.hj) {
    w.hj = (...a: unknown[]) => (w.hj.q ??= []).push(a);
    w._hjSettings = { hjid: Number(t.hotjar), hjsv: 6 };
    script("seo-hotjar", `https://static.hotjar.com/c/hotjar-${t.hotjar}.js?sv=6`);
  }
  for (const [where, code] of [["head", custom.head], ["body", custom.body]] as const) {
    if (!code || document.querySelector(`[data-seo-custom="${where}"]`)) continue;
    const parsed = document.createRange().createContextualFragment(code);
    const mark = document.createElement("meta"); mark.dataset.seoCustom = where;
    document[where].append(mark, parsed);
  }
}
/** The Google Ads conversion for a sent quote request. */
export function conversion(t: Trackers) {
  const w = window as any;
  if (t.ads && t.adsLabel) w.gtag?.("event", "conversion", { send_to: `${t.ads}/${t.adsLabel}` });
  w.fbq?.("track", "Lead");
}
