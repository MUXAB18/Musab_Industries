// Every platform sits behind publish(post, account). Anything that cannot be posted
// through an API falls back to "ready to copy" so the owner can paste it by hand.
export type PublishPost = { text: string; mediaUrl?: string | null; link?: string | null };
export type PublishAccount = { platform: string; externalId: string | null; token: string | null; expiresAt: Date | null };
export type PublishResult = { status: "published"; externalId: string } | { status: "ready_to_copy"; reason: string };
export class ReconnectError extends Error {}

const GRAPH = "https://graph.facebook.com/v23.0";
async function call(url: string, init: RequestInit) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(30000) });
  const text = await res.text();
  let json: Record<string, any> = {};
  try { json = JSON.parse(text); } catch { /* empty body */ }
  if (!res.ok) {
    if (res.status === 401 || json.error?.code === 190) throw new ReconnectError("The access token has expired or was revoked. Reconnect this account.");
    throw new Error(`${res.status}: ${json.error?.message ?? json.message ?? text.slice(0, 200)}`);
  }
  return { json, headers: res.headers };
}
const form = (o: Record<string, string>) => ({ method: "POST", body: new URLSearchParams(o) });

async function facebook(p: PublishPost, a: PublishAccount): Promise<PublishResult> {
  const message = p.link ? `${p.text}\n\n${p.link}` : p.text;
  const { json } = p.mediaUrl
    ? await call(`${GRAPH}/${a.externalId}/photos`, form({ url: p.mediaUrl, caption: message, access_token: a.token! }))
    : await call(`${GRAPH}/${a.externalId}/feed`, form({ message: p.text, ...(p.link ? { link: p.link } : {}), access_token: a.token! }));
  return { status: "published", externalId: String(json.post_id ?? json.id) };
}

async function instagram(p: PublishPost, a: PublishAccount): Promise<PublishResult> {
  if (!p.mediaUrl) return { status: "ready_to_copy", reason: "Instagram needs a public image address." };
  const { json: box } = await call(`${GRAPH}/${a.externalId}/media`, form({ image_url: p.mediaUrl, caption: p.text, access_token: a.token! }));
  for (let i = 0; i < 10; i++) {
    const { json } = await call(`${GRAPH}/${box.id}?fields=status_code&access_token=${encodeURIComponent(a.token!)}`, { method: "GET" });
    if (json.status_code === "FINISHED") break;
    if (json.status_code === "ERROR") throw new Error("Instagram could not process the image.");
    await new Promise((r) => setTimeout(r, 2000));
  }
  const { json } = await call(`${GRAPH}/${a.externalId}/media_publish`, form({ creation_id: String(box.id), access_token: a.token! }));
  return { status: "published", externalId: String(json.id) };
}

async function linkedin(p: PublishPost, a: PublishAccount): Promise<PublishResult> {
  const version = process.env.LINKEDIN_API_VERSION;
  if (!version) return { status: "ready_to_copy", reason: "Set LINKEDIN_API_VERSION once LinkedIn approves API access." };
  const author = a.externalId!.startsWith("urn:") ? a.externalId! : `urn:li:organization:${a.externalId}`;
  // LinkedIn treats these characters as markup in commentary.
  const text = (p.link ? `${p.text}\n\n${p.link}` : p.text).replace(/[\\|{}@\[\]()<>#*_~]/g, (c) => (c === "#" ? c : `\\${c}`));
  const { headers } = await call("https://api.linkedin.com/rest/posts", {
    method: "POST",
    headers: { Authorization: `Bearer ${a.token}`, "Content-Type": "application/json", "LinkedIn-Version": version, "X-Restli-Protocol-Version": "2.0.0" },
    body: JSON.stringify({ author, commentary: text, visibility: "PUBLIC", distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] }, lifecycleState: "PUBLISHED", isReshareDisabledByAuthor: false }),
  });
  return { status: "published", externalId: headers.get("x-restli-id") ?? "unknown" };
}

export async function publish(post: PublishPost, account: PublishAccount): Promise<PublishResult> {
  if (account.platform === "gbp") return { status: "ready_to_copy", reason: "Google Business Profile is posted by hand." };
  if (!account.token || !account.externalId) return { status: "ready_to_copy", reason: "This account is not connected to the API." };
  if (account.expiresAt && account.expiresAt.getTime() < Date.now()) throw new ReconnectError("The access token has expired. Reconnect this account.");
  if (account.platform === "facebook") return facebook(post, account);
  if (account.platform === "instagram") return instagram(post, account);
  if (account.platform === "linkedin") return linkedin(post, account);
  return { status: "ready_to_copy", reason: "No publisher for this platform." };
}

/** Latest engagement numbers, where the platform offers them to a page token. */
export async function fetchMetrics(externalId: string, account: PublishAccount) {
  if (!account.token) return null;
  const t = encodeURIComponent(account.token);
  if (account.platform === "facebook") {
    const { json } = await call(`${GRAPH}/${externalId}?fields=likes.summary(true).limit(0),comments.summary(true).limit(0),shares&access_token=${t}`, { method: "GET" });
    return { likes: json.likes?.summary?.total_count ?? 0, comments: json.comments?.summary?.total_count ?? 0, shares: json.shares?.count ?? 0 };
  }
  if (account.platform === "instagram") {
    const { json } = await call(`${GRAPH}/${externalId}?fields=like_count,comments_count&access_token=${t}`, { method: "GET" });
    return { likes: json.like_count ?? 0, comments: json.comments_count ?? 0 };
  }
  return null;
}
