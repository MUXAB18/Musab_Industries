// All posting times are Pakistan time (UTC+5, no daylight saving). Safe to use in the browser.
const OFFSET = 5 * 3_600_000;
const DAY = 86_400_000;
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "2026-11-30" and "09:30" in Pakistan to a real instant. Null when either is not valid. */
export function fromPk(day: string, time: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const d = new Date(`${day}T${time}:00+05:00`);
  return Number.isNaN(+d) || pkDay(d) !== day ? null : d; // rejects 31 February
}
export const pkDay = (d: Date) => new Date(+d + OFFSET).toISOString().slice(0, 10);
export const pkClock = (d: Date) => new Date(+d + OFFSET).toISOString().slice(11, 16);
/** Value for a datetime-local input. */
export const pkInput = (d: Date) => `${pkDay(d)}T${pkClock(d)}`;
export const parseInput = (v: string) => fromPk(v.slice(0, 10), v.slice(11, 16));
const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY;
const dayText = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);
export const addDays = (day: string, n: number) => dayText(dayNumber(day) + n);
export const weekdayOf = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();

export type Repeat = {
  frequency: "daily" | "weekly" | "monthly"; interval: number; weekdays: number[]; monthDay: number | null;
  time: string; startDate: string; endDate: string | null;
};

/**
 * Times a repeat falls due between two instants. `index` counts from the first occurrence ever,
 * so rotating through several posts gives the same answer every time it is worked out.
 */
export function occurrences(r: Repeat, from: Date, to: Date, max = 200) {
  const out: { at: Date; index: number }[] = [];
  const first = dayNumber(r.startDate), step = Math.max(1, r.interval);
  const monday = (n: number) => n - ((weekdayOf(dayText(n)) + 6) % 7);
  const start = new Date(`${r.startDate}T00:00:00Z`);
  let index = 0;
  for (let n = first; n < first + 3660 && out.length < max; n++) {
    const day = dayText(n);
    if (r.endDate && day > r.endDate) break;
    let hit: boolean;
    if (r.frequency === "daily") hit = (n - first) % step === 0;
    else if (r.frequency === "weekly") hit = ((monday(n) - monday(first)) / 7) % step === 0 && r.weekdays.includes(weekdayOf(day));
    else {
      const d = new Date(n * DAY);
      const months = (d.getUTCFullYear() - start.getUTCFullYear()) * 12 + d.getUTCMonth() - start.getUTCMonth();
      const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
      hit = months % step === 0 && d.getUTCDate() === Math.min(r.monthDay ?? start.getUTCDate(), last);
    }
    if (!hit) continue;
    const at = fromPk(day, r.time);
    if (!at) break;
    if (at > to) break;
    if (at >= from) out.push({ at, index });
    index++;
  }
  return out;
}

/** The next weekly posting time after `after` that is not already taken. */
export function nextSlot(slots: { weekday: number; time: string }[], after: Date, taken: Set<number>, days = 120): Date | null {
  for (let i = 0; i <= days; i++) {
    const day = addDays(pkDay(after), i);
    const times = slots.filter((s) => s.weekday === weekdayOf(day)).map((s) => s.time).sort();
    for (const t of times) {
      const at = fromPk(day, t);
      if (at && at > after && !taken.has(+at)) return at;
    }
  }
  return null;
}

export function describeRepeat(r: Repeat) {
  const every = (unit: string) => (r.interval > 1 ? `every ${r.interval} ${unit}s` : `every ${unit}`);
  const what = r.frequency === "daily" ? every("day")
    : r.frequency === "weekly" ? `${every("week")} on ${[1, 2, 3, 4, 5, 6, 0].filter((d) => r.weekdays.includes(d)).map((d) => WEEKDAYS[d].slice(0, 3)).join(", ")}`
    : `${every("month")} on day ${r.monthDay ?? Number(r.startDate.slice(8))}`;
  return `${what[0].toUpperCase()}${what.slice(1)} at ${r.time}`;
}
