// Alerts to the owner's Telegram. The bot is connected under Automation > Settings;
// TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID on the server work too.
import { decrypt, encrypt } from "./crypto";
import { getTelegram, writeSetting, type Telegram } from "./settings";

/** What BotFather hands out. Checked because the token becomes part of an address. */
const TOKEN = /^\d{5,20}:[A-Za-z0-9_-]{30,100}$/;
const EMPTY: Telegram = { token: "", chatId: "", botName: "", chatName: "" };
const UNREACHABLE = "The website could not reach Telegram. This internet connection may be blocking it: turn on a VPN on this computer, or connect the bot on the live website, then try again.";

export type TelegramState = Telegram & { from: "panel" | "server" };

/** The bot in use, with its token readable. Null when there is none. */
export async function telegramState(): Promise<TelegramState | null> {
  const saved = await getTelegram();
  // A token saved under a different encryption key cannot be read; it is treated as not connected.
  try { if (saved.token) return { ...saved, token: decrypt(saved.token), from: "panel" }; } catch { return null; }
  const token = process.env.TELEGRAM_BOT_TOKEN;
  return token ? { ...EMPTY, token, chatId: process.env.TELEGRAM_CHAT_ID ?? "", from: "server" } : null;
}
export const telegramConfigured = async () => !!(await telegramState())?.chatId;

async function api(token: string, method: string, body: object = {}) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
  }).catch(() => { throw new Error(UNREACHABLE); });
  if (!res.ok) throw new Error(`Telegram ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json().catch(() => ({}))).result;
}
const send = (token: string, chatId: string, text: string) => api(token, "sendMessage", { chat_id: chatId, text, disable_web_page_preview: true });

export async function sendTelegram(text: string): Promise<"sent" | "logged"> {
  const bot = await telegramState();
  if (!bot?.chatId) { console.log(`[telegram not sent: not configured]\n${text}`); return "logged"; }
  await send(bot.token, bot.chatId, text);
  return "sent";
}

/** Saves a bot after Telegram confirms the token. The chat is chosen in the next step. */
export async function connectBot(token: string) {
  if (!TOKEN.test(token)) throw new Error("That is not a bot token. Copy the whole line BotFather sent, such as 123456789:AA...");
  const me = await api(token, "getMe").catch((e) => { throw /Telegram 40[14]/.test(String(e.message)) ? new Error("Telegram does not accept this token. Copy it again from BotFather.") : e; });
  const botName = String(me?.username ?? "");
  await writeSetting("telegram", { ...EMPTY, token: encrypt(token), botName });
  return botName;
}

type Chat = { id: number; title?: string; first_name?: string; last_name?: string; username?: string };
/** Uses the chat that wrote to the bot most recently, and says hello there so it can be seen on the phone. */
export async function findChat() {
  const bot = await telegramState();
  if (!bot) throw new Error("Save the bot token first.");
  const updates: Record<string, { chat?: Chat } | undefined>[] = (await api(bot.token, "getUpdates")) ?? [];
  const chat = updates.map((u) => (u.message ?? u.my_chat_member ?? u.channel_post)?.chat).filter((c): c is Chat => !!c).at(-1);
  if (!chat) throw new Error("No message has reached the bot yet. Open it in Telegram, press Start, send hi, then try again.");
  const chatName = chat.title ?? ([chat.first_name, chat.last_name].filter(Boolean).join(" ") || chat.username || String(chat.id));
  await send(bot.token, String(chat.id), "Connected. Alerts from your website will arrive here.");
  await writeSetting("telegram", { token: encrypt(bot.token), botName: bot.botName, chatId: String(chat.id), chatName });
  return chatName;
}
export const disconnectBot = () => writeSetting("telegram", EMPTY);
