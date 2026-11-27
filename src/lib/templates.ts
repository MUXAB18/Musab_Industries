import type { Slug } from "@/config/businesses";
import { businesses, GROUP_NAME } from "@/config/businesses";

export const TEMPLATE_KEYS = ["auto_reply", "followup_1", "followup_3", "followup_7", "followup_14"] as const;
export type TemplateKey = (typeof TEMPLATE_KEYS)[number];
export const TEMPLATE_LABELS: Record<TemplateKey, string> = {
  auto_reply: "Auto reply (sent at once)", followup_1: "Follow-up, day 1", followup_3: "Follow-up, day 3", followup_7: "Follow-up, day 7", followup_14: "Follow-up, day 14",
};
export const FOLLOWUP_DAYS = [1, 3, 7, 14] as const;
export const PLACEHOLDERS = ["contact_name", "company", "product", "quantity", "country", "business_name", "moq", "sample_days", "unsubscribe_url"];

export function render(text: string, vars: Record<string, string>) {
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k: string) => (k in vars ? vars[k] : m));
}

export function defaultTemplates(slug: Slug): Record<TemplateKey, { subject: string; body: string }> {
  const trade = businesses[slug].trade.toLowerCase();
  const sign = `\n\nKind regards,\n{{business_name}}\n${GROUP_NAME}, Sialkot, Pakistan`;
  return {
    auto_reply: { subject: "We received your request, {{contact_name}}", body: `Hello {{contact_name}},\n\nThank you for your enquiry about {{product}} for {{company}}. We have received your request for {{quantity}} pieces and a person will reply with a quote or follow-up questions.\n\nIf you have a tech pack, drawing or reference photos, you can reply to this email with them.${sign}` },
    followup_1: { subject: "A few details for your {{product}} quote", body: `Hello {{contact_name}},\n\nTo quote accurately it helps to know your material preference, finishing, packaging and target delivery date. Reply with whatever you have so far.${sign}` },
    followup_3: { subject: "Would a sample help, {{contact_name}}?", body: `Hello {{contact_name}},\n\nBefore any bulk order we make a sample for your approval, usually in about {{sample_days}} days. Shall we plan one for {{product}}?${sign}` },
    followup_7: { subject: "Still sourcing {{product}}?", body: `Hello {{contact_name}},\n\nAre you still looking for a ${trade} supplier for {{company}}? Our minimum is {{moq}} pieces. If your plans have changed, a short reply is enough.${sign}` },
    followup_14: { subject: "Shall we close your request?", body: `Hello {{contact_name}},\n\nWe have not heard back about {{product}}, so this is our last follow-up. Reply any time and we will pick it up where we left off.${sign}` },
  };
}
