# WhatsApp automation plan

Written 29 November 2026. Nothing in this plan is built yet.

**Decision, 29 November 2026:** the owner will use the current number, +92 370 8316591, which is on the WhatsApp Business app, and wants it free. Start with the app's own tools: see [whatsapp-setup.md](whatsapp-setup.md). The chat flow below can only run on this number if it is connected by a Meta Solution Partner or Tech Provider ("coexistence").

## Goal

A buyer writes on WhatsApp. They get an automatic reply, choose a category, answer a few short questions, and appear in the admin panel as a lead in that category. Everything about the automation itself lives in the automation panel. A person then takes over the chat.

## The chat

1. Buyer sends any message.
2. Reply: "Welcome to Musab Industries. What do you need?" with three buttons: **Custom clothing**, **Leather goods**, **Surgical items**.
3. A list of the product types in that category.
4. "How many pieces do you need?"
5. "Which country are you in, and what is your name or company?"
6. "Thank you. Our team will reply soon." The lead is saved and the team is alerted.

Rules:

- After step 6 the automation stops, so it never talks over a person.
- A buyer who writes "person" or answers with something unexpected twice is handed to a person.
- A buyer who writes "stop" gets no more automatic messages.
- Outside business hours the welcome says when the team will answer.
- A returning buyer is matched by phone number and not asked everything again.
- No prices, delivery dates or certification claims are sent automatically.

## What the panels get

| Screen | Use |
|---|---|
| Automation: WhatsApp (new) | Chats by category, unread first, reply box |
| Automation: WhatsApp settings (owner) | On/off switch, message wording, business hours, connection details and test |
| Admin: Leads | Only the lead itself, marked as coming from WhatsApp, with a link to its chat |

The reply box shows the time left in the 24-hour window. After it closes, only an approved template can be sent.

## Steps

### 0. Make the live website work (needed first)

On 29 November 2026 `https://musab-industries.vercel.app/api/health` answered "database unreachable". Meta sends chats to a public address, so the live site needs:

- a Postgres database, with migrations run and the owner account created
- the environment values from `.env.example`, with new secrets
- `NEXT_PUBLIC_SITE_URL` set to the real address
- `DISABLE_SCHEDULER=1` and a cron service calling `/api/cron` every minute
- the current uncommitted work reviewed, committed and pushed

### 1. Meta setup (owner)

- The number is decided (above). Keeping it in the phone app while automating it is only possible through a Solution Partner or Tech Provider. Becoming a Tech Provider needs business verification and app review, and Meta describes it as a role for serving client businesses. Whether Pakistani numbers qualify is not confirmed. Registering the number directly would require deleting its WhatsApp account first.
- While connected through coexistence, Meta lists broadcast lists as disabled and linked devices as unlinked.
- In the existing Meta app, add the WhatsApp use case and create or connect a WhatsApp Business account.
- Create a system user and a permanent token with `business_management`, `whatsapp_business_messaging` and `whatsapp_business_management`.
- Add a payment method in Meta Business Manager.
- If Meta asks to publish the app: app icon, privacy policy page and data deletion page. The website has no privacy policy yet.
- Enter the token and app secret in the automation panel yourself. Never send them in a chat.

### 2. Build (Claude)

- Tables for WhatsApp chats and messages; each Meta message ID stored once, because Meta resends a message that was not acknowledged.
- `/api/whatsapp`: webhook verification, signature check with the app secret, quick acknowledgement.
- The question flow above, creating leads with source `whatsapp` through the existing `createLead`.
- WhatsApp screen, reply box, settings, and team alert (Telegram or email once configured).
- Tests against a stand-in for Meta, so nothing is sent during testing.

This can be written and tested on this computer before step 0 is finished.

### 3. Test and switch on (together)

- Connect the webhook and try the whole chat with Meta's test number or your own phone.
- Create templates for messaging after 24 hours (for example "your quote is ready") and wait for approval, which can take up to 24 hours.
- Switch on.

## Costs and limits (Meta documentation, read 29 November 2026)

- Free-form replies inside 24 hours: the first 1,000 delivered per number each month are free; after that each is charged. The Pakistan rate was not checked.
- Without a payment method, Meta delivers these only within the free amount.
- Messages after 24 hours must use approved templates. Check the rate card for their price.
- Up to 3 reply buttons (20 characters each); lists up to 10 rows.
- Hosting and database costs depend on the provider chosen.

## Sources

- https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started
- https://developers.facebook.com/documentation/development/create-an-app/whatsapp-use-case
- https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/interactive-reply-buttons-messages
- https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/interactive-list-messages
- https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/send-messages
- https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/overview
- https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
- https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users
- https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/phone-numbers
- https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/get-started-for-tech-providers

The webhook signature page was not read; confirm it while building.
