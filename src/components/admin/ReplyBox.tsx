"use client";
import { useState, useTransition } from "react";
import { aiReply, reply } from "@/app/admin/actions/leads";
import Submit from "./Submit";

export default function ReplyBox({ leadId, to, templates, ai }: { leadId: number; to: string; templates: { label: string; subject: string; body: string }[]; ai: boolean }) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  return (
    <form action={reply} className="a-form">
      <input type="hidden" name="id" value={leadId} />
      <p className="a-muted">To {to}</p>
      <div className="a-row">
        <label>Start from a template
          <select defaultValue="" onChange={(e) => { const t = templates[Number(e.target.value)]; if (t) { setSubject(t.subject); setBody(t.body); } }}>
            <option value="">Blank message</option>
            {templates.map((t, i) => <option key={t.label} value={i}>{t.label}</option>)}
          </select>
        </label>
        <button type="button" className="a-btn ghost" disabled={!ai || busy} title={ai ? "" : "Add ANTHROPIC_API_KEY to use AI drafting"}
          onClick={() => start(async () => { setError(""); const r = await aiReply(leadId); if (r.error) setError(r.error); else { setSubject(r.subject ?? ""); setBody(r.body ?? ""); } })}>
          {busy ? "Drafting…" : "Draft with AI"}
        </button>
      </div>
      {error && <p className="a-flash bad" role="alert">{error}</p>}
      <label>Subject<input name="subject" value={subject} onChange={(e) => setSubject(e.target.value)} required /></label>
      <label>Message<textarea name="body" rows={10} value={body} onChange={(e) => setBody(e.target.value)} required /></label>
      <Submit>Send reply</Submit>
    </form>
  );
}
