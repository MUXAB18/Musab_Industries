/** Blocks certification and medical claims that have not been verified in the automation settings. */
const RULES: [string, RegExp][] = [
  ["CE", /\bCE[\s-]?(mark(ed|ing)?|certifi\w*|approved|compliant)\b|\bCE\b(?=\s*(,|\)|and ISO))/i],
  ["ISO", /\bISO[\s-]?\d{3,5}\b/i],
  ["FDA", /\bFDA\b/i],
  ["MDR", /\bMDR[\s-]?(compliant|certifi\w*|approved)\b/i],
  ["certified", /\bcertifi(ed|cation|cate)s?\b/i],
  ["GOTS", /\bGOTS\b/], ["OEKO-TEX", /\bOEKO[\s-]?TEX\b/i], ["BSCI", /\bBSCI\b/], ["SEDEX", /\bSEDEX\b/i],
  ["WRAP", /\bWRAP[\s-]certifi\w*/i], ["GMP", /\bGMP\b/], ["LWG", /\bLWG\b|Leather Working Group/i],
  ["medical grade", /\bmedical[\s-]grade\b|\bsurgical[\s-]grade\b/i],
  ["sterile", /\bsterile\b|\bsterili[sz]ed\b/i],
];
export function findClaims(text: string, verified: string[] = []) {
  const ok = new Set(verified.map((v) => v.trim().toLowerCase()));
  return RULES.filter(([name, re]) => !ok.has(name.toLowerCase()) && re.test(text)).map(([name]) => name);
}
export const claimError = (found: string[]) => `Unverified claim: ${found.join(", ")}. Remove it, or add it under Automation > Settings > Verified claims once you actually hold it.`;
