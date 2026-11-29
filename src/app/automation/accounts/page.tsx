import Submit from "@/components/admin/Submit";
import { Flash, Title, fmt } from "@/components/admin/ui";
import { Status } from "@/components/automation/ui";
import { removeAccount, saveAccount, testAccountAction } from "@/app/admin/actions/social";
import { getSocialSettings } from "@/lib/social-settings";
import { PLATFORM, PLATFORMS, platformLabel, type Platform } from "@/lib/social-platforms";
import { allAccounts, gate, type Query } from "../data";

type Acc = Awaited<ReturnType<typeof allAccounts>>[number];
function AccountForm({ a, platform }: { a?: Acc; platform: Platform }) {
  return (
    <form action={saveAccount} className="a-form">
      {a ? <input type="hidden" name="id" value={a.id} /> : <input type="hidden" name="platform" value={platform} />}
      <div className="a-row">
        <label>Account name<input name="accountName" defaultValue={a?.name ?? "Musab Industries"} required /></label>
        <label>Page, account or organisation ID<input name="externalId" defaultValue={a?.externalId ?? ""} /></label>
      </div>
      <div className="a-row">
        <label>Access token {a?.hasToken ? "(saved; fill in to replace)" : "(optional)"}<input name="token" type="password" autoComplete="off" /></label>
        <label>Token expires<input name="expiresAt" type="date" defaultValue={a?.expiresAt ? new Date(+a.expiresAt + 5 * 3_600_000).toISOString().slice(0, 10) : ""} /></label>
        {a && <label>Status<select name="status" defaultValue={a.status}><option value="active">Active</option><option value="reconnect">Reconnect</option><option value="disabled">Disabled</option></select></label>}
      </div>
      <p className="a-muted">{PLATFORM[platform].setup}</p>
      <Submit>{a ? "Save account" : `Add ${platformLabel(platform)}`}</Submit>
    </form>
  );
}

export default async function Accounts({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await gate("/automation/accounts");
  const [accounts, settings] = await Promise.all([allAccounts(), getSocialSettings()]);
  const owner = user.role === "owner", soon = Date.now() + settings.tokenWarnDays * 86_400_000;
  return (
    <>
      <Title>Social accounts</Title>
      <Flash q={await searchParams} />
      <p className="a-muted">One account on each platform, used for custom clothing, leather goods and surgical instruments alike. Without a token and ID an account works in copy-and-paste mode: posts are prepared on time and you publish them by hand.</p>
      <div className="a-cols">
        {PLATFORMS.map((p) => {
          // A disabled account stays listed only while there is no working one, so it can be switched back on.
          const all = accounts.filter((a) => a.platform === p), live = all.filter((a) => a.status !== "disabled");
          const shown = live.length ? live : all.slice(-1);
          return (
            <section key={p} className="a-card">
              <header className="d-head"><h2>{platformLabel(p)}</h2><span className={`a-badge ${live.length ? "s-active" : ""}`}>{live.length ? "Added" : "Not added"}</span></header>
              {shown.map((a) => {
                const manual = a.platform === "gbp" || !a.hasToken || !a.externalId;
                const expiring = a.status === "active" && a.expiresAt && +a.expiresAt < soon;
                return (
                  <div key={a.id} className="a-form">
                    <p><b>{a.name}</b> <Status status={expiring ? "reconnect" : a.status} /> <span className="a-muted">{manual ? "copy and paste" : "publishes by itself"}</span></p>
                    {(a.status === "reconnect" || expiring) && <p className="a-flash bad">{expiring ? `The token expires ${fmt(a.expiresAt, false)}.` : "This account stopped working."} Paste a new token and save.</p>}
                    {a.lastError && <p className="au-note bad">{a.lastError}</p>}
                    {a.lastCheckedAt && <p className="a-muted">Last tested {fmt(a.lastCheckedAt)}{a.lastError ? "" : ": working"}.</p>}
                    {owner ? (
                      <>
                        <details open={a.status === "reconnect"}><summary>Change</summary><AccountForm a={a} platform={p} /></details>
                        <div className="a-row">
                          {!manual && <form action={testAccountAction}><input type="hidden" name="id" value={a.id} /><Submit className="a-btn ghost">Test connection</Submit></form>}
                          <form action={removeAccount}><input type="hidden" name="id" value={a.id} /><Submit className="a-btn danger" confirm="Remove this account? Its scheduled posts are removed too.">Remove</Submit></form>
                        </div>
                      </>
                    ) : <p className="a-muted">Only the owner can change accounts.</p>}
                  </div>
                );
              })}
              {!live.length && (owner ? <details><summary>Add {platformLabel(p)}</summary><AccountForm platform={p} /></details> : !shown.length && <p className="a-muted">Only the owner can add accounts.</p>)}
            </section>
          );
        })}
      </div>
      <p className="a-muted">LinkedIn must approve your developer app before it can post. A Meta app still in development mode makes posts that only people on that app can see. Until posting works, use copy and paste.</p>
    </>
  );
}
