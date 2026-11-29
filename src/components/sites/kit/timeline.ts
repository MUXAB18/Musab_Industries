import type { Facts } from "@/lib/settings";

/** Where the order terms fall on a scale of weeks, counted from the agreed brief. */
export function timeline(facts: Facts) {
  const [lo = 0, hi = lo] = (facts.leadWeeks.match(/\d+(\.\d+)?/g) ?? []).map(Number);
  const sample = facts.sampleDays / 7;
  const timed = lo > 0 && hi >= lo;
  // An even number of weeks with room after the longest bulk run.
  const weeks = Math.max(6, Math.ceil((sample + (timed ? hi : 4) + 0.5) / 2) * 2);
  const every = weeks > 20 ? Math.ceil(weeks / 12) : 1;
  const x = (w: number) => `${((Math.min(w, weeks) / weeks) * 100).toFixed(2)}%`;
  const marks = Array.from({ length: weeks + 1 }, (_, w) => w).filter((w) => w % every === 0);
  const bulk = timed ? sample + lo : weeks * 0.6;
  return { lo, hi, sample, bulk, timed, weeks, marks, x };
}
