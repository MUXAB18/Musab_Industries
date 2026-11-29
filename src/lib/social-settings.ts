import { eq } from "drizzle-orm";
import { db, settings } from "@/db";
import type { Slug } from "@/config/businesses";
import { writeSetting } from "./settings";

export type SocialSettings = {
  paused: boolean; // stops every automatic and manual send
  requireOwnerApproval: boolean;
  maxAttempts: number;
  lateLimitHours: number; // a post this late is not sent, so a stopped scheduler cannot flood the pages later
  notifyTelegram: boolean;
  notifyEmail: boolean;
  autoDraftBlog: boolean;
  autoDraftSince: string | null; // only articles published after this are drafted
  tokenWarnDays: number;
  hashtags: Partial<Record<Slug, string>>;
};
export const defaultSocialSettings: SocialSettings = {
  paused: false, requireOwnerApproval: true, maxAttempts: 5, lateLimitHours: 24, notifyTelegram: true, notifyEmail: true,
  autoDraftBlog: false, autoDraftSince: null, tokenWarnDays: 7, hashtags: {},
};

/** Unlike other settings this one does not fall back silently: "paused" must never be lost to a database hiccup. */
export async function getSocialSettings(): Promise<SocialSettings> {
  const [row] = await db.select().from(settings).where(eq(settings.key, "social"));
  return { ...defaultSocialSettings, ...((row?.value as Partial<SocialSettings>) ?? {}) };
}
export async function saveSocialSettings(change: Partial<SocialSettings>) {
  await writeSetting("social", { ...(await getSocialSettings()), ...change });
}

export async function beat(at = new Date()) { await writeSetting("social:heartbeat", { at: at.toISOString() }); }
export async function lastBeat(): Promise<Date | null> {
  const [row] = await db.select().from(settings).where(eq(settings.key, "social:heartbeat"));
  const at = (row?.value as { at?: string } | undefined)?.at;
  return at ? new Date(at) : null;
}
