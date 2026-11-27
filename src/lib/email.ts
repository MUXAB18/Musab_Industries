export type Mail = { to: string; subject: string; text: string; headers?: Record<string, string>; idempotencyKey?: string };

/** "send" needs RESEND_API_KEY and FROM_EMAIL. Otherwise messages are only recorded ("log"). */
export const emailMode = (): "send" | "log" =>
  process.env.EMAIL_MODE !== "log" && process.env.RESEND_API_KEY && process.env.FROM_EMAIL ? "send" : "log";

export async function sendEmail(m: Mail): Promise<"sent" | "logged"> {
  if (emailMode() === "log") { console.log(`[email not sent: not configured] to=${m.to} subject=${m.subject}`); return "logged"; }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json", ...(m.idempotencyKey ? { "Idempotency-Key": m.idempotencyKey } : {}) },
    body: JSON.stringify({ from: process.env.FROM_EMAIL, to: [m.to], subject: m.subject, text: m.text, headers: m.headers, reply_to: process.env.REPLY_TO_EMAIL || undefined }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return "sent";
}
