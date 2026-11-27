import type { Facts, Scoring } from "./settings";

const FREE = new Set(["gmail.com","googlemail.com","yahoo.com","yahoo.co.uk","hotmail.com","hotmail.co.uk","outlook.com","live.com","msn.com","icloud.com","me.com","aol.com","proton.me","protonmail.com","gmx.com","gmx.de","gmx.net","web.de","mail.com","mail.ru","yandex.com","yandex.ru","zoho.com","qq.com","163.com","orange.fr","free.fr","libero.it","t-online.de"]);
export const isFreeEmail = (email: string) => FREE.has(email.split("@")[1]?.toLowerCase() ?? "");

export type ScoreInput = { email: string; quantity?: number | null; companyWebsite?: string | null; targetPrice?: number | null; country?: string | null; message?: string | null };

export function scoreLead(l: ScoreInput, rules: Scoring, facts: Pick<Facts, "moq" | "priceMin" | "priceMax">) {
  const reasons: string[] = [];
  let score = 0;
  const add = (ok: boolean, points: number, why: string) => { if (ok && points) { score += points; reasons.push(`+${points} ${why}`); } };
  const free = isFreeEmail(l.email);
  add((l.quantity ?? 0) >= facts.moq, rules.moqPoints, `quantity meets the minimum of ${facts.moq}`);
  add(!!l.email && !free, rules.businessEmailPoints, "business email");
  add(!!l.companyWebsite?.trim(), rules.websitePoints, "company website provided");
  // Target price only counts once a price range is set in Settings.
  const price = l.targetPrice ?? null;
  const hasRange = facts.priceMin != null || facts.priceMax != null;
  add(price != null && hasRange && price >= (facts.priceMin ?? 0) && price <= (facts.priceMax ?? Infinity), rules.targetPricePoints, "target price within range");
  add(!!l.country && rules.priorityCountries.some((c) => c.toLowerCase() === l.country!.toLowerCase()), rules.priorityCountryPoints, "priority country");
  add((l.message?.trim().length ?? 0) >= rules.messageMinLength, rules.messagePoints, "detailed message");
  return { score, reasons, freeEmail: free, isHot: score >= rules.hotThreshold };
}

export function sourceFrom(utm: Record<string, string> | undefined, referrer: string | undefined) {
  const s = `${utm?.utm_source ?? ""}`.toLowerCase();
  const r = (referrer ?? "").toLowerCase();
  if (/linkedin|lnkd\.in/.test(s || r)) return "linkedin";
  if (/instagram|^ig$/.test(s || r)) return "instagram";
  if (/facebook|fb\.|^fb$/.test(s || r)) return "facebook";
  if (/^gbp$|google[_ -]?business|maps\.google|business\.google/.test(s || r) || utm?.utm_campaign === "gbp") return "gbp";
  if (!s && /(google|bing|duckduckgo|ecosia|yahoo|yandex|qwant)\./.test(r)) return "seo";
  return "direct";
}
