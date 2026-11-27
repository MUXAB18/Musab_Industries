"use client";
import { useState } from "react";
import { saveTemplate } from "@/app/admin/actions/replies";
import { render, PLACEHOLDERS } from "@/lib/templates";
import Submit from "./Submit";

export default function TemplateEditor({ business, tkey, initial, sample }: { business: string; tkey: string; initial: { subject: string; body: string }; sample: Record<string, string> }) {
  const [subject, setSubject] = useState(initial.subject);
  const [body, setBody] = useState(initial.body);
  const followup = tkey.startsWith("followup");
  const shown = render(body, sample) + (followup && !body.includes("unsubscribe_url") ? `\n\n--\nNo more follow-ups: ${sample.unsubscribe_url}` : "");
  return (
    <div className="a-cols">
      <form action={saveTemplate} className="a-card a-form">
        <input type="hidden" name="business" value={business} /><input type="hidden" name="key" value={tkey} />
        <label>Subject<input name="subject" value={subject} onChange={(e) => setSubject(e.target.value)} required /></label>
        <label>Message<textarea name="body" rows={16} value={body} onChange={(e) => setBody(e.target.value)} required /></label>
        <p className="a-muted">Placeholders: {PLACEHOLDERS.map((p) => <code key={p}>{`{{${p}}}`}</code>)}</p>
        <div className="a-row">
          <Submit name="intent" value="save">Save template</Submit>
          <Submit className="a-btn ghost" name="intent" value="test">Send me a test</Submit>
          <Submit className="a-btn ghost" name="intent" value="reset" confirm="Replace your wording with the original?">Restore original</Submit>
        </div>
      </form>
      <section className="a-card" aria-label="Preview">
        <h2>Preview</h2>
        <p className="a-muted">With a sample buyer</p>
        <p><b>{render(subject, sample)}</b></p>
        <pre className="a-pre">{shown}</pre>
      </section>
    </div>
  );
}
