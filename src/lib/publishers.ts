// Every platform sits behind publish(post, account). Anything that cannot be posted
// through an API falls back to "ready to copy" so the owner can paste it by hand.
import type { PublishMedia } from "./social-media";

export type PublishPost = { text: string; media: PublishMedia[]; link?: string | null };
export type PublishAccount = { platform: string; externalId: string | null; token: string | null; expiresAt: Date | null };
export type PublishResult = { status: "published"; externalId: string; url?: string } | { status: "ready_to_copy"; reason: string };
export class ReconnectError extends Error {}
/** `retry` is true only when we know the post did not go out and trying again could work. */
export class PublishError extends Error {
  constructor(message: string, public retry: boolean) { super(message); }
}

const GRAPH = "https://graph.facebook.com/v23.0";
const LINKEDIN = "https://api.linkedin.com/rest";
const RATE_LIMITS = [4, 17, 32, 613];
const UNSURE = "The platform did not confirm, so the post may already be live. Check the page before trying again.";

/** "publish" is the one request that makes a post visible. After it starts, an unclear failure is never retried. */
type Stage = "prepare" | "publish";

async function call(url: string, init: RequestInit, stage: Stage = "prepare") {
  let res: Response, text: string;
  try {
    res = await fetch(url, { ...init, signal: AbortSignal.timeout(30000) });
    text = await res.text();
  } catch (e) {
    const code = (e as { cause?: { code?: string } }).cause?.code ?? "";
    const neverSent = ["ENOTFOUND", "ECONNREFUSED", "EAI_AGAIN", "UND_ERR_CONNECT_TIMEOUT"].includes(code);
    if (stage === "publish" && !neverSent) throw new PublishError(UNSURE, false);
    throw new PublishError(`Could not reach the platform: ${e instanceof Error ? e.message : e}`, true);
  }
  let json: Record<string, any> = {};
  try { json = JSON.parse(text); } catch { /* empty body */ }
  if (!res.ok) {
    if (res.status === 401 || json.error?.code === 190) throw new ReconnectError("The access token has expired or was revoked. Reconnect this account.");
    const said: string = json.error?.message ?? json.message ?? text.slice(0, 200);
    // Facebook's answer to a token that may not post to the Page names a permission that no longer exists.
    const message = `${res.status}: ${said.includes("publish_actions") ? "The saved token cannot post to this Page. Under Accounts, save the token of a Page admin (or the Page's own token) with pages_manage_posts." : said}`;
    if (res.status === 429 || RATE_LIMITS.includes(json.error?.code)) throw new PublishError(`Rate limited. ${message}`, true);
    if (res.status >= 500) throw stage === "publish" ? new PublishError(`${UNSURE} (${message})`, false) : new PublishError(message, true);
    throw new PublishError(message, stage === "prepare" && !!json.error?.is_transient);
  }
  return { json, headers: res.headers };
}
const form = (o: Record<string, string>) => ({ method: "POST", body: new URLSearchParams(o) });
const pause = () => new Promise((r) => setTimeout(r, Number(process.env.SOCIAL_POLL_MS ?? 2000)));

/**
 * Only the Page's own token may post to it. A Page admin's token can ask Facebook for that one, so either may be saved.
 * Null when Facebook does not hand one out.
 */
async function pageToken(page: string, token: string): Promise<string | null> {
  try {
    const { json } = await call(`${GRAPH}/${encodeURIComponent(page)}?fields=access_token&access_token=${encodeURIComponent(token)}`, { method: "GET" });
    return typeof json.access_token === "string" && json.access_token ? json.access_token : null;
  } catch (e) {
    // An expired token and a passing fault are reported as such. Nothing has been posted yet.
    if (e instanceof PublishError && !e.retry) return null;
    throw e;
  }
}

/** Facebook fetches public pictures itself; otherwise the bytes are uploaded. */
async function facebookPhoto(m: PublishMedia, fields: Record<string, string>, pageId: string, stage: Stage) {
  if (m.public) return call(`${GRAPH}/${pageId}/photos`, form({ url: m.url, ...fields }), stage);
  const { data, mime } = await m.load();
  const body = new FormData();
  for (const [k, v] of Object.entries(fields)) body.set(k, v);
  body.set("source", new Blob([new Uint8Array(data)], { type: mime }), "picture.jpg");
  return call(`${GRAPH}/${pageId}/photos`, { method: "POST", body }, stage);
}

async function facebook(p: PublishPost, a: PublishAccount): Promise<PublishResult> {
  const page = a.externalId!, message = p.link ? `${p.text}\n\n${p.link}` : p.text;
  const token = (await pageToken(page, a.token!)) ?? a.token!;
  let json: Record<string, any>;
  if (!p.media.length) ({ json } = await call(`${GRAPH}/${page}/feed`, form({ message: p.text, ...(p.link ? { link: p.link } : {}), access_token: token }), "publish"));
  else if (p.media.length === 1) ({ json } = await facebookPhoto(p.media[0], { caption: message, access_token: token }, page, "publish"));
  else {
    const attached: Record<string, string> = {};
    for (const [i, m] of p.media.entries()) {
      const { json: photo } = await facebookPhoto(m, { published: "false", access_token: token }, page, "prepare");
      attached[`attached_media[${i}]`] = JSON.stringify({ media_fbid: String(photo.id) });
    }
    ({ json } = await call(`${GRAPH}/${page}/feed`, form({ message, ...attached, access_token: token }), "publish"));
  }
  const id = String(json.post_id ?? json.id);
  return { status: "published", externalId: id, url: `https://www.facebook.com/${id}` };
}

async function instagramReady(id: string, token: string) {
  for (let i = 0; i < 10; i++) {
    const { json } = await call(`${GRAPH}/${id}?fields=status_code&access_token=${encodeURIComponent(token)}`, { method: "GET" });
    if (json.status_code === "ERROR") throw new PublishError("Instagram could not process a picture.", false);
    if (json.status_code !== "IN_PROGRESS") return;
    await pause();
  }
  throw new PublishError("Instagram is still processing the pictures.", true);
}

async function instagram(p: PublishPost, a: PublishAccount): Promise<PublishResult> {
  const token = a.token!, user = a.externalId!;
  if (!p.media.length) return { status: "ready_to_copy", reason: "Instagram needs a picture." };
  if (p.media.some((m) => !m.public)) return { status: "ready_to_copy", reason: "Instagram can only fetch pictures from a public https address. This works on the live site, not on this computer." };
  const container = async (fields: Record<string, string>) => String((await call(`${GRAPH}/${user}/media`, form({ ...fields, access_token: token }))).json.id);
  let box: string;
  if (p.media.length === 1) box = await container({ image_url: p.media[0].url, caption: p.text });
  else {
    const children: string[] = [];
    for (const m of p.media) { const id = await container({ image_url: m.url, is_carousel_item: "true" }); await instagramReady(id, token); children.push(id); }
    box = await container({ media_type: "CAROUSEL", children: children.join(","), caption: p.text });
  }
  await instagramReady(box, token);
  const { json } = await call(`${GRAPH}/${user}/media_publish`, form({ creation_id: box, access_token: token }), "publish");
  // The address is a convenience; the post is already live if this fails.
  const url = await call(`${GRAPH}/${json.id}?fields=permalink&access_token=${encodeURIComponent(token)}`, { method: "GET" }).then((r) => r.json.permalink as string | undefined, () => undefined);
  return { status: "published", externalId: String(json.id), url };
}

const linkedinHeaders = (token: string, version: string) =>
  ({ Authorization: `Bearer ${token}`, "Content-Type": "application/json", "LinkedIn-Version": version, "X-Restli-Protocol-Version": "2.0.0" });
const organisation = (id: string) => (id.startsWith("urn:") ? id : `urn:li:organization:${id}`);

async function linkedin(p: PublishPost, a: PublishAccount): Promise<PublishResult> {
  const version = process.env.LINKEDIN_API_VERSION;
  if (!version) return { status: "ready_to_copy", reason: "Set LINKEDIN_API_VERSION once LinkedIn approves API access." };
  const author = organisation(a.externalId!), headers = linkedinHeaders(a.token!, version);
  const images: string[] = [];
  for (const m of p.media) {
    const { json } = await call(`${LINKEDIN}/images?action=initializeUpload`, { method: "POST", headers, body: JSON.stringify({ initializeUploadRequest: { owner: author } }) });
    const { data, mime } = await m.load();
    await call(String(json.value.uploadUrl), { method: "PUT", headers: { Authorization: `Bearer ${a.token}`, "Content-Type": mime }, body: new Uint8Array(data) });
    images.push(String(json.value.image));
  }
  // LinkedIn treats these characters as markup in commentary.
  const text = (p.link ? `${p.text}\n\n${p.link}` : p.text).replace(/[\\|{}@\[\]()<>#*_~]/g, (c) => (c === "#" ? c : `\\${c}`));
  const content = images.length === 1 ? { media: { id: images[0] } } : images.length ? { multiImage: { images: images.map((id) => ({ id })) } } : undefined;
  const { headers: out } = await call(`${LINKEDIN}/posts`, {
    method: "POST", headers,
    body: JSON.stringify({ author, commentary: text, visibility: "PUBLIC", distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] }, ...(content ? { content } : {}), lifecycleState: "PUBLISHED", isReshareDisabledByAuthor: false }),
  }, "publish");
  const id = out.get("x-restli-id") ?? "unknown";
  return { status: "published", externalId: id, url: id.startsWith("urn:") ? `https://www.linkedin.com/feed/update/${id}` : undefined };
}

const connected = (a: PublishAccount) => !!(a.token && a.externalId);
function checkExpiry(a: PublishAccount) {
  if (a.expiresAt && a.expiresAt.getTime() < Date.now()) throw new ReconnectError("The access token has expired. Reconnect this account.");
}

export async function publish(post: PublishPost, account: PublishAccount): Promise<PublishResult> {
  if (account.platform === "gbp") return { status: "ready_to_copy", reason: "Google Business Profile is posted by hand." };
  if (!connected(account)) return { status: "ready_to_copy", reason: "This account is not connected to the API." };
  checkExpiry(account);
  if (account.platform === "facebook") return facebook(post, account);
  if (account.platform === "instagram") return instagram(post, account);
  if (account.platform === "linkedin") return linkedin(post, account);
  return { status: "ready_to_copy", reason: "No publisher for this platform." };
}

/** Asks the platform who the token belongs to. Reads only; nothing is posted. */
export async function testAccount(a: PublishAccount): Promise<string> {
  if (a.platform === "gbp") return "Google Business Profile is posted by hand; there is nothing to test.";
  if (!connected(a)) return "No token or ID saved, so posts will be prepared for copy and paste.";
  checkExpiry(a);
  if (a.platform === "linkedin") {
    const version = process.env.LINKEDIN_API_VERSION;
    if (!version) throw new PublishError("Set LINKEDIN_API_VERSION on the server first.", false);
    const id = organisation(a.externalId!).split(":").pop()!;
    const { json } = await call(`${LINKEDIN}/organizations/${encodeURIComponent(id)}`, { method: "GET", headers: linkedinHeaders(a.token!, version) });
    return `Connected to ${json.localizedName ?? `organisation ${id}`}.`;
  }
  const read = async (fields: string) => (await call(`${GRAPH}/${encodeURIComponent(a.externalId!)}?fields=${fields}&access_token=${encodeURIComponent(a.token!)}`, { method: "GET" })).json;
  if (a.platform === "instagram") return `Connected to ${(await read("username")).username ?? a.externalId}.`;
  // Only a Page has a category. A personal profile ID would answer to its name, yet apps cannot post to it.
  const page = await read("name,category").catch((e) => { if (String(e.message).includes("(category)")) return null; throw e; });
  if (!page?.category) throw new PublishError("This ID is not a Facebook Page; it looks like a personal profile. Enter the Page ID and Page token from me/accounts.", false);
  const name = page.name ?? a.externalId;
  // Reading a Page is not enough: check that this token can also post to it.
  const ask = async (path: string) => (await call(`${GRAPH}/${path}${path.includes("?") ? "&" : "?"}access_token=${encodeURIComponent(a.token!)}`, { method: "GET" })).json;
  if (!(await pageToken(a.externalId!, a.token!)) && (await ask("me?fields=id")).id !== a.externalId)
    throw new PublishError(`The token can read the Page ${name} but cannot post to it. Save the token of a Page admin, or the Page's own token.`, false);
  // A person's token lists what it was allowed to do; a Page's token has no such list.
  const allowed = await ask("me/permissions").then((j) => j.data as { permission: string; status: string }[] | undefined, () => undefined);
  if (allowed && !allowed.some((x) => x.permission === "pages_manage_posts" && x.status === "granted"))
    throw new PublishError(`The token is missing the pages_manage_posts permission, so it cannot post to the Page ${name}.`, false);
  return `Connected to the Page ${name}. It can post.`;
}

export type Numbers = { impressions?: number; clicks?: number; likes?: number; comments?: number; shares?: number };

/** Insight answers hold one value per metric. A metric the platform left out stays unknown, not zero. */
async function insights(id: string, metrics: string, token: string) {
  const { json } = await call(`${GRAPH}/${id}/insights?metric=${metrics}&access_token=${token}`, { method: "GET" });
  const out: Record<string, any> = {};
  for (const m of (json.data ?? []) as { name: string; period?: string; values?: { value: unknown }[] }[])
    if (!m.period || m.period === "lifetime") out[m.name] = m.values?.[0]?.value;
  return out;
}
const total = (v: unknown) => (typeof v === "number" ? v : undefined);
const sum = (v: unknown) => (v && typeof v === "object" ? Object.values(v).reduce<number>((n, x) => n + (Number(x) || 0), 0) : undefined);

/**
 * Latest numbers for one post, where the platform offers them. Facebook's are read from the post's insights,
 * which need read_insights; reading likes and comments off the post itself needs permissions a posting token lacks.
 */
export async function fetchMetrics(externalId: string, account: PublishAccount): Promise<Numbers | null> {
  if (!account.token) return null;
  const id = encodeURIComponent(externalId);
  if (account.platform === "facebook") {
    const own = account.externalId ? await pageToken(account.externalId, account.token) : null;
    const got = await insights(id, "post_media_view,post_clicks,post_reactions_by_type_total,post_activity_by_action_type", encodeURIComponent(own ?? account.token));
    if (!Object.keys(got).length) return null;
    // An action nobody took is left out of the list, which means none.
    const did = got.post_activity_by_action_type as Record<string, number> | undefined;
    return {
      impressions: total(got.post_media_view), clicks: total(got.post_clicks), likes: sum(got.post_reactions_by_type_total),
      comments: did && (did.comment ?? 0), shares: did && (did.share ?? 0),
    };
  }
  if (account.platform === "instagram") {
    const t = encodeURIComponent(account.token);
    const { json } = await call(`${GRAPH}/${id}?fields=like_count,comments_count&access_token=${t}`, { method: "GET" });
    // Views and shares are extra: without them the likes and comments are still worth keeping.
    const more = await insights(id, "views,shares", t).catch((e) => { if (e instanceof PublishError) return {} as Record<string, unknown>; throw e; });
    return { impressions: total(more.views), likes: json.like_count ?? 0, comments: json.comments_count ?? 0, shares: total(more.shares) };
  }
  return null;
}
