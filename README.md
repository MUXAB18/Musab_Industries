# Musab Industries

Lead generation, automation and admin system for Musab Industries & Co. (Sialkot): one website with a front page and three business sections, a lead pipeline, an admin panel, content and social publishing, and SEO reporting. One Next.js 15 codebase and one Postgres database.

## Run it on this computer

```bash
npm install
cp .env.example .env.local   # fill in the first block (skip if .env.local already exists)
npm run db:setup             # starts a private Postgres on port 5433, creates tables, seeds data
npm run dev                  # http://localhost:3000
```

| Address | What it is |
|---|---|
| `http://localhost:3000` | Musab Industries front page: choose one of three |
| `http://localhost:3000/clothing` | Custom clothing |
| `http://localhost:3000/leather` | Leather goods |
| `http://localhost:3000/surgical` | Surgical instruments |
| `http://localhost:3000/admin` | Admin panel. Sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env.local` |

After a restart of the computer run `npm run db:start` again.

`ADMIN_PASSWORD` is only used to create the first owner. Change it later under Settings > Users.

## Switch on the outside services

Each one is off until its variables are set. Settings > Connected services shows what is on.

| Feature | Variables | Notes |
|---|---|---|
| Sending email | `RESEND_API_KEY`, `FROM_EMAIL`, `REPLY_TO_EMAIL` | Verify the sending domain in Resend. Until then emails are **recorded but not sent**. |
| Hot lead alerts | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Create a bot with @BotFather, send it a message, read the chat id from `getUpdates`. Test it under Settings. |
| AI drafts | `ANTHROPIC_API_KEY` | Replies, social posts, blog posts, product copy. Nothing is sent or published without approval. |
| Tag Manager and GA4 | `GTM_ID` or `GTM_ID_<SITE>` | In GTM add a GA4 tag and triggers for `quote_submit` (mark as conversion in GA4), `whatsapp_click`, `email_click`. Every event carries `business`. Tags load only after the visitor accepts the cookie banner. |
| Search Console | `GOOGLE_SERVICE_ACCOUNT_JSON`, `GSC_SITE_<SITE>` | Add the service account's email as a user on each property. Synced daily. |
| Facebook, Instagram | Page token and ID, entered under Social | Meta app review is needed for publishing. Without it, posts become "ready to copy". |
| LinkedIn | Token, organisation ID, `LINKEDIN_API_VERSION` | Needs approved API access; copy and paste until then. |
| Google Business Profile | none | Always copy and paste. |

Tokens are pasted by hand; there is no "log in with Meta or LinkedIn" button, so the `*_APP_ID` / `*_CLIENT_ID` variables are not used yet.

## Buyer replies

Replies are not read from your mailbox automatically. Either log them on the lead ("Buyer replied by email"), change the lead's status, or connect your mail provider's inbound webhook:

```
POST /api/inbound-email          Authorization: Bearer $WEBHOOK_SECRET
{ "from": "buyer@brand.com", "subject": "...", "text": "..." }

POST /api/social/enquiry         Authorization: Bearer $WEBHOOK_SECRET
{ "business": "leather", "platform": "instagram", "name": "...", "message": "...", "email": "optional" }
```

## Scheduled work

Follow-ups, scheduled posts, stale leads, metrics, Search Console sync and the Monday report all run from one scheduler tick.

- A normal server (`npm run build && npm start`) runs it every minute by itself.
- On serverless hosting set `DISABLE_SCHEDULER=1` and call `GET /api/cron` every minute with `Authorization: Bearer $CRON_SECRET`.
- Or use system cron: `* * * * * cd /path/to/site && npm run jobs`

Failed emails and alerts retry up to 5 times, then show on the dashboard.

## Going live

1. Use a server with a persistent disk (uploaded files are kept in `data/uploads`) and a Postgres database. Serverless hosts need file storage added first.
2. Set `DATABASE_URL`, fresh random secrets, `NEXT_PUBLIC_SITE_URL` (your one domain) and `ADMIN_URL`. Only if a business gets its own domain, set `DOMAIN_CLOTHING` / `DOMAIN_LEATHER` / `DOMAIN_SURGICAL` and rebuild.
3. `npm run db:migrate && npm run db:seed`, then `npm run build && npm start`, behind HTTPS and a proxy that sets `x-real-ip`.
4. Back up daily: `npm run db:backup` (writes to `data/backups`; copy them off the server).
5. Monitor `/api/health`.

Keep `TOKEN_ENCRYPTION_KEY` safe: stored social tokens cannot be read without it.

## Checks

```bash
npm run typecheck
npm test          # the build guide's acceptance checklist, on a throwaway database
```

## Fill in before launch

- WhatsApp, minimum order, sample time, lead time and price range for each site (Admin > Settings). The seeded values are placeholders. The contact email is set in `src/config/site.ts`; leather and surgical can override it in Admin > Settings.
- Leather opening screen pictures are in `public/hero/` (jacket, belt, wallet, rocks); replace a file to change a picture. The wallet and belt pictures had their original marks replaced with the Musab "M"; the belt was cut from a design mock-up, so a clean photo of it would look sharper. The leather site header uses `public/logo-musab-mono.png`, a white and grey version of the logo.
- Surgical pictures are in `public/surgical/` (scissors, forceps, tweezers, holder): the supplied pictures with the Musab logo added (`scripts/brand_scissors.py`, `scripts/brand_instruments.py`; the scissors had another brand name, which was removed). Make sure you may use them, or swap in photos of your own instruments.
- Real photos: `public/products/leather/<id>.webp`, `public/products/surgical/<id>.webp`, factory photos in `public/factory/<site>/`. Product ids are in `src/content/`.
- Process and "about" wording for each site (`src/config/businesses.ts`).
- A privacy policy page, reviewed for GDPR.
- Surgical: no certification or medical claims until they are held. Certification words are blocked in the admin editor (Settings > Verified claims).

## Where things are

| Path | Contents |
|---|---|
| `src/config/businesses.ts` | The three businesses: products, categories, defaults |
| `src/db/schema.ts`, `drizzle/` | Database tables and migrations (`npm run db:generate` after changes) |
| `src/lib/` | Lead scoring and pipeline, follow-ups, publishers, AI, Search Console, reports |
| `src/app/page.tsx`, `src/components/hub/` | Front page with the three doors |
| `src/app/clothing/` | Clothing pages |
| `src/app/sites/[site]/` | Pages shared by the three sections (reached through `src/middleware.ts`) |
| `src/app/admin/` | Admin panel |
