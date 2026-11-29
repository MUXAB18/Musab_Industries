import { db, socialSlots, businesses as businessRows } from "@/db";
import { siteUrl } from "@/config/businesses";
import { CATEGORIES } from "@/lib/categories";
import { isPublicUrl, listMedia, mediaPath } from "@/lib/social-media";
import { canApprove } from "@/lib/social-schedule";
import { getSocialSettings } from "@/lib/social-settings";
import { aiConfigured } from "@/lib/ai";
import { allAccounts } from "./data";

/** Everything the composer needs besides the post itself. */
export async function composerProps(user: { email: string; role: string }) {
  const [accounts, media, settings, slots, ids] = await Promise.all([
    allAccounts(), listMedia(undefined, 300), getSocialSettings(),
    db.select({ id: socialSlots.id }).from(socialSlots),
    db.select({ id: businessRows.id, slug: businessRows.slug }).from(businessRows),
  ]);
  return {
    businesses: CATEGORIES.map(({ slug, name }) => ({ slug, name, link: isPublicUrl(siteUrl(slug)) ? siteUrl(slug) : null, hashtags: settings.hashtags[slug] ?? "" })),
    slots: slots.length,
    accounts: accounts.filter((a) => a.status !== "disabled").map((a) => ({ id: a.id, platform: a.platform, name: a.name, manual: a.platform === "gbp" || !a.hasToken || !a.externalId })),
    library: media.map((m) => ({ url: mediaPath(m.key), name: m.name, width: m.width, height: m.height, business: ids.find((b) => b.id === m.businessId)?.slug ?? "" })),
    aiOn: aiConfigured(), canApprove: canApprove(user, settings),
  };
}
