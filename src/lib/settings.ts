import { eq } from "drizzle-orm";
import { db, settings } from "@/db";
import { businesses, type Slug } from "@/config/businesses";
import { site } from "@/config/site";

export type Scoring = {
  moqPoints: number; businessEmailPoints: number; websitePoints: number; targetPricePoints: number;
  priorityCountryPoints: number; messagePoints: number; messageMinLength: number; hotThreshold: number;
  priorityCountries: string[];
};
export const defaultScoring: Scoring = {
  moqPoints: 30, businessEmailPoints: 15, websitePoints: 10, targetPricePoints: 15,
  priorityCountryPoints: 10, messagePoints: 5, messageMinLength: 120, hotThreshold: 50,
  priorityCountries: ["Germany", "France", "Netherlands", "Belgium", "Italy", "Spain", "Austria", "Sweden", "Denmark", "Norway", "Switzerland", "Poland"],
};

export type Facts = {
  moq: number; sampleDays: number; leadWeeks: string; priceMin: number | null; priceMax: number | null;
  email: string; whatsapp: string; hours: string;
  /** Per product overrides for MOQ and the price range text. */
  products: Record<string, { moq?: number; price?: string }>;
};
/** The alert bot connected in the automation panel. `token` is encrypted. */
export type Telegram = { token: string; chatId: string; botName: string; chatName: string };
export type Notifications = { reportEmail: string; telegramEnabled: boolean; weeklyReport: boolean };

async function read<T>(key: string, fallback: T): Promise<T> {
  try {
    const [row] = await db.select().from(settings).where(eq(settings.key, key));
    return row ? { ...fallback, ...(row.value as Partial<T>) } : fallback;
  } catch { return fallback; } // pages still render if the database is unreachable
}
export async function writeSetting(key: string, value: object) {
  await db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
}

export const defaultFacts = (slug: Slug): Facts => ({
  ...businesses[slug].defaults, email: site.email, whatsapp: site.whatsapp, hours: site.hours, products: {},
});
export const getFacts = (slug: Slug) => read<Facts>(`business:${slug}`, defaultFacts(slug));
export const getScoring = () => read<Scoring>("scoring", defaultScoring);
export const getNotifications = () => read<Notifications>("notifications", { reportEmail: process.env.ADMIN_EMAIL ?? "", telegramEnabled: true, weeklyReport: true });
export const getTelegram = () => read<Telegram>("telegram", { token: "", chatId: "", botName: "", chatName: "" });
/** Certification words the owner has confirmed they really hold. Empty by default. */
export const getVerifiedClaims = async () => (await read<{ list: string[] }>("verifiedClaims", { list: [] })).list;
