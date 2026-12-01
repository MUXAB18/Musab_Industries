import Submit from "@/components/admin/Submit";
import { connectTelegram, disconnectTelegram, findTelegramChat, testTelegram } from "@/app/admin/actions/settings";
import type { TelegramState } from "@/lib/telegram";

/** Connecting the alert bot, one step at a time. The token is never sent back to the browser. */
export default function TelegramCard({ bot }: { bot: Pick<TelegramState, "chatId" | "botName" | "chatName" | "from"> | null }) {
  const connected = !!bot?.chatId;
  const disconnect = bot?.from === "panel" && <form action={disconnectTelegram}><Submit className="a-btn danger" confirm="Disconnect Telegram? Alerts stop until you connect again.">Disconnect</Submit></form>;
  return (
    <section className="a-card a-form" id="telegram">
      <header className="a-row"><h2>Telegram alerts</h2><span className={`a-badge ${connected ? "s-active" : ""}`}>{connected ? "connected" : "not connected"}</span></header>
      {!bot ? (
        <>
          <p>Get a message on your phone when a hot buyer writes or a post needs you.</p>
          <ol className="au-steps">
            <li>In Telegram, open <a href="https://t.me/BotFather" target="_blank" rel="noreferrer">@BotFather</a> and send <code>/newbot</code>.</li>
            <li>Give the bot a name, then a username ending in <code>bot</code>.</li>
            <li>Copy the token BotFather sends and paste it here.</li>
          </ol>
          <form action={connectTelegram} className="a-row">
            <label className="au-grow">Bot token<input name="token" type="password" autoComplete="off" required placeholder="123456789:AA..." /></label>
            <Submit>Save token</Submit>
          </form>
        </>
      ) : !connected ? (
        <>
          <ol className="au-steps">
            <li>Open {bot.botName ? <a href={`https://t.me/${bot.botName}`} target="_blank" rel="noreferrer">@{bot.botName}</a> : "your bot"} in Telegram, press <b>Start</b> and send <code>hi</code>.</li>
            <li>For a team group instead: add the bot to the group and send <code>/start@{bot.botName || "your_bot"}</code> there.</li>
            <li>Come back and press <b>Find my chat</b>.</li>
          </ol>
          <div className="a-row"><form action={findTelegramChat}><Submit>Find my chat</Submit></form>{disconnect}</div>
        </>
      ) : (
        <>
          <p>{bot.from === "panel" ? <>Alerts go to <b>{bot.chatName}</b>{bot.botName && <> through @{bot.botName}</>}.</> : "Set on the server with TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID."}</p>
          <div className="a-row"><form action={testTelegram}><Submit className="a-btn ghost">Send test message</Submit></form>{disconnect}</div>
        </>
      )}
    </section>
  );
}
