import Link from "next/link";
import Submit from "@/components/admin/Submit";
import Copy from "@/components/admin/Copy";
import { fmt } from "@/components/admin/ui";
import { deliveryAction, refreshMetrics, saveMetrics } from "@/app/admin/actions/social";
import { linkFor, mediaOf, textFor } from "@/lib/social";
import { platformLabel, withLink } from "@/lib/social-platforms";
import { pkInput } from "@/lib/social-time";
import { businessName, type Delivery } from "@/app/automation/data";
import type { Slug } from "@/config/businesses";

const LABELS: Record<string, string> = {
  draft: "Draft", review: "Waiting for approval", approved: "Approved", scheduled: "Scheduled", publishing: "Sending", ready_to_copy: "Ready to copy",
  published: "Published", failed: "Failed", rejected: "Rejected", cancelled: "Skipped", active: "Active", paused: "Paused", ended: "Ended", reconnect: "Reconnect", disabled: "Disabled",
};
export const statusLabel = (s: string) => LABELS[s] ?? s;
export const Status = ({ status }: { status: string }) => <span className={`a-badge s-${status}`}>{statusLabel(status)}</span>;

export function Pictures({ media }: { media: string[] }) {
  if (!media.length) return null;
  return (
    <ul className="au-thumbs">
      {media.map((url, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <li key={url}><a href={url} target="_blank" rel="noreferrer"><img src={url} alt={`Picture ${i + 1}`} loading="lazy" /></a></li>
      ))}
    </ul>
  );
}

const NUMBERS = [["impressions", "Views"], ["clicks", "Clicks"], ["likes", "Likes"], ["comments", "Comments"], ["shares", "Shares"]] as const;

/** One post on one account, with whatever can be done to it now. */
export function DeliveryRow({ d, back, showTitle = true }: { d: Delivery; back: string; showTitle?: boolean }) {
  const { post: p, item, account: a, metrics } = d, platform = a.platform;
  const text = withLink(platform, textFor(item, platform), linkFor(item, d.business as Slug, platform));
  const held = p.status === "scheduled" && a.status === "reconnect";
  const waiting = p.status === "ready_to_copy" || p.status === "failed";
  const time = p.publishedAt ?? p.nextAttemptAt ?? p.scheduledAt;
  // Facebook and Instagram report on posts the app sent; anything else is typed in.
  const automatic = (platform === "facebook" || platform === "instagram") && a.hasToken && a.status === "active" && !!p.externalPostId;
  const hidden = <><input type="hidden" name="id" value={p.id} /><input type="hidden" name="back" value={back} /></>;
  return (
    <li className="au-delivery">
      <div className="au-line">
        <time dateTime={time.toISOString()}>{fmt(time)}</time>
        <div>
          {showTitle && <Link href={`/automation/posts/${item.id}`} className="au-title">{item.title}</Link>}
          <span className="a-muted">{platformLabel(platform)} · {a.name} · {businessName(d.business)}{p.recurringId ? " · repeats" : ""}</span>
        </div>
        <Status status={held ? "reconnect" : p.status} />
      </div>
      {held && <p className="au-note bad">Waiting for the account to be reconnected. <Link href="/automation/accounts">Open Accounts</Link></p>}
      {p.error && !held && <p className={`au-note ${p.status === "failed" ? "bad" : ""}`}>{p.error}</p>}
      {waiting && (
        <details open={p.status === "ready_to_copy"}>
          <summary>Post it by hand</summary>
          <pre className="a-pre">{text}</pre>
          <Pictures media={mediaOf(item)} />
          <div className="a-row">
            <Copy text={text} />
            <form action={deliveryAction} className="a-row au-grow">{hidden}<label>Link to the published post (optional)<input name="reference" placeholder="https://" /></label><Submit name="intent" value="published">I posted it</Submit></form>
          </div>
        </details>
      )}
      {(p.status === "scheduled" || waiting || p.status === "cancelled") && (
        <div className="a-row au-actions">
          <form action={deliveryAction}>{hidden}<Submit className="a-btn ghost" name="intent" value="now" confirm={`Send this to ${a.name} now?`}>{waiting ? "Try again now" : "Publish now"}</Submit></form>
          <form action={deliveryAction} className="a-row">{hidden}<input type="datetime-local" name="at" aria-label="New date and time, Pakistan time" defaultValue={pkInput(p.scheduledAt)} /><Submit className="a-btn ghost" name="intent" value="move">{p.status === "scheduled" ? "Move" : "Schedule again"}</Submit></form>
          {p.status !== "cancelled" && <form action={deliveryAction}>{hidden}<Submit className="a-btn danger" name="intent" value="cancel" confirm="Remove this from the schedule?">{p.status === "scheduled" ? (p.recurringId ? "Skip this one" : "Cancel") : "Remove"}</Submit></form>}
        </div>
      )}
      {p.status === "published" && (
        <>
          {metrics && (
            <dl className="au-numbers">
              {NUMBERS.filter(([k]) => metrics[k] != null).map(([k, label]) => <div key={k}><dt>{label}</dt><dd>{metrics[k]!.toLocaleString("en-GB")}</dd></div>)}
            </dl>
          )}
          <p className="a-muted">
            {metrics ? `Last updated ${fmt(metrics.capturedAt)}` : automatic ? "No numbers yet. They are collected every hour." : "No numbers yet."}
            {p.externalUrl && <> · <a href={p.externalUrl} target="_blank" rel="noreferrer">View post</a></>}
          </p>
          {automatic ? (
            <form action={refreshMetrics}>{hidden}<Submit className="a-btn ghost">Get latest numbers</Submit></form>
          ) : (
            <details><summary>Enter results</summary>
              <form action={saveMetrics} className="a-row">{hidden}{NUMBERS.map(([k, label]) => <label key={k}>{label}<input name={k} type="number" min={0} step={1} defaultValue={metrics?.[k] ?? ""} /></label>)}<Submit>Save results</Submit></form>
            </details>
          )}
        </>
      )}
    </li>
  );
}
