// Rules for each platform. Used by the browser (previews) and the server (checks), so no server imports here.
export const PLATFORMS = ["facebook", "instagram", "linkedin", "gbp"] as const;
export type Platform = (typeof PLATFORMS)[number];
export const isPlatform = (v: string): v is Platform => (PLATFORMS as readonly string[]).includes(v);

export const PLATFORM: Record<Platform, { label: string; maxText: number; maxMedia: number; needsMedia: boolean; sendsLink: boolean; setup: string }> = {
  facebook: { label: "Facebook", maxText: 63206, maxMedia: 10, needsMedia: false, sendsLink: true, setup: "Page ID and a long-lived access token (the Page's own, or yours as a Page admin) with pages_manage_posts and pages_read_engagement, plus read_insights for post numbers." },
  instagram: { label: "Instagram", maxText: 2200, maxMedia: 10, needsMedia: true, sendsLink: false, setup: "Instagram business account ID (linked to a Facebook Page) and a Page access token with instagram_basic and instagram_content_publish, plus instagram_manage_insights for post numbers." },
  linkedin: { label: "LinkedIn", maxText: 3000, maxMedia: 10, needsMedia: false, sendsLink: true, setup: "Company page (organisation) ID and a token with w_organization_social. Also set LINKEDIN_API_VERSION on the server." },
  gbp: { label: "Google Business Profile", maxText: 1500, maxMedia: 1, needsMedia: false, sendsLink: true, setup: "Nothing to connect. The post is prepared for you to copy and paste." },
};
export const platformLabel = (p: string) => (isPlatform(p) ? PLATFORM[p].label : p);

/** The text as it will leave: platform wording, plus the link where that platform shows links. */
export const withLink = (platform: string, text: string, link?: string | null) =>
  link && isPlatform(platform) && PLATFORM[platform].sendsLink ? `${text}\n\n${link}` : text;

export type MediaFacts = { url: string; width?: number; height?: number };

/** Reasons a platform would refuse this post. An empty list means it is fine. */
export function problems(platform: string, post: { text: string; link?: string | null; media: MediaFacts[] }): string[] {
  if (!isPlatform(platform)) return ["Unknown platform."];
  const r = PLATFORM[platform], out: string[] = [];
  const length = withLink(platform, post.text, post.link).length;
  if (!post.text.trim()) out.push(`${r.label}: write some text.`);
  if (length > r.maxText) out.push(`${r.label}: ${length - r.maxText} characters too long (limit ${r.maxText}).`);
  if (r.needsMedia && !post.media.length) out.push(`${r.label}: add at least one picture.`);
  if (post.media.length > r.maxMedia) out.push(`${r.label}: ${r.maxMedia === 1 ? "one picture" : `${r.maxMedia} pictures`} at most.`);
  if (platform === "instagram") {
    const tags = post.text.match(/#[\p{L}\p{N}_]+/gu)?.length ?? 0;
    if (tags > 30) out.push(`Instagram: 30 hashtags at most (there are ${tags}).`);
    // Instagram accepts shapes from 4:5 (tall) to 1.91:1 (wide).
    if (post.media.some((m) => m.width && m.height && (m.width / m.height < 0.79 || m.width / m.height > 1.92))) out.push("Instagram: a picture is too tall or too wide. Use a shape between 4:5 and 1.91:1.");
  }
  return out;
}
