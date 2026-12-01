# Musab Industries

Lead generation, automation and admin system for Musab Industries & Co. (Sialkot): one website with a front page and three categories (custom clothing, leather goods, surgical instruments), leads, orders, products, an admin panel, and content and social publishing. One Next.js 15 codebase and one Postgres database.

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
| `http://localhost:3000/automation` | Automation: social posting, content and emails (same sign-in) |

`npm run dev` starts the database by itself, also after a restart of the computer. If the database stops while the website is already running, run `npm run db:start`.

`ADMIN_PASSWORD` is only used to create the first owner. Change it later under Settings > Users.

## Switch on the outside services

Each one is off until its variables are set. Automation > Settings > System check shows what is on.

| Feature | Variables | Notes |
|---|---|---|
| Sending email | `RESEND_API_KEY`, `FROM_EMAIL`, `REPLY_TO_EMAIL` | Verify the sending domain in Resend. Until then emails are **recorded but not sent**. |
| Hot lead alerts | none, or `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Create a bot with @BotFather, then connect it at the top of Automation > Settings: paste the token, send the bot a message, press Find my chat. The token is stored encrypted. |
| AI drafts | `ANTHROPIC_API_KEY` | Replies, social posts, blog posts, product copy. Nothing is sent or published without approval. |
| Tag Manager and GA4 | `GTM_ID` or `GTM_ID_<SITE>` | In GTM add a GA4 tag and triggers for `quote_submit` (mark as conversion in GA4), `whatsapp_click`, `email_click`. Every event carries `business`. Tags load only after the visitor accepts the cookie banner. |
| Search Console | `GOOGLE_SERVICE_ACCOUNT_JSON`, `GSC_SITE_<SITE>` | Add the service account's email as a user on each property. Synced daily. |
| Facebook, Instagram | Page token and ID, entered under `/automation/accounts` | A Meta app in development mode makes posts only its own people can see; going Live needs a privacy policy page and may need App Review. Accounts without a token are "ready to copy". Instagram also needs the site on a public https address. |
| LinkedIn | Token, organisation ID, `LINKEDIN_API_VERSION` | Needs approved API access; copy and paste until then. |
| Google Business Profile | none | Always copy and paste. |

Tokens are pasted by hand; there is no "log in with Meta or LinkedIn" button, so the `*_APP_ID` / `*_CLIENT_ID` variables are not used yet. `LINKEDIN_API_VERSION` must be set for LinkedIn.

## Admin panel (`/admin`)

| Page | What it does |
|---|---|
| Dashboard | New leads, open orders, late orders |
| Leads | One list per category or all together; list or drag-and-drop board; add by hand, edit, move category, move many at once, download as a spreadsheet |
| Orders | Items, stages (quoted to delivered), due date, courier and tracking number, payments received, history; download as a spreadsheet |
| Products | Add, edit, hide, order and photograph website products. The list shipped with the code is copied into the database the first time this page is opened; after that the database is what the website shows |
| Customers | One row per buyer, with their leads, orders and order value |
| Settings (owner) | Website contact details, minimum order and prices per category, lead scoring, team |

Payments are only recorded; no money is handled. Buyers cannot see order tracking on the website. Home page animations and showcases use fixed pictures and are not changed by the Products page.

Anything automatic (social posting, content drafts, email wording, alerts, connected services, error log) is in the automation panel, not here.

There are no SEO pages in the admin panel; they are in the SEO panel. The older ranking tables and Search Console sync are still stored but have no screen.

## SEO panel (`/seopanel`)

Its own sign-in and session, using the team accounts from Admin > Settings. Global Settings, Analytics and Tags and backup import are for the owner.

| Screens | What they change |
|---|---|
| Page SEO, Bulk Meta Editor | Titles, descriptions, sharing cards, structured data, robots, pictures, extra content and sitemap settings per page |
| Blog Manager, Media Library | Blog posts (draft, scheduled, published) and pictures |
| Content Manager, Text Editor, Page Links | Words, pictures and links changed on a live preview |
| Redirects, Sitemap, Robots.txt, llms.txt | Technical files |
| Site Layout, Global Settings, Analytics and Tags | Header and footer per category, company details, tracking codes |
| Page Analyzer, SEO Audit, Activity and Undo, Backup and Import | Checks, history and copies |

Things to know:
- Content Manager text and picture changes, Text Editor and Page Links are applied in the browser after the page loads. They are not in the page source. Page SEO, Page data, blog posts, Site Layout and extra content are.
- The Page Analyzer, Media scan and previews open the site at `NEXT_PUBLIC_SITE_URL` (or `SEO_FETCH_BASE`), so it must be the address the site really runs on. Redirects are read through the same address on a live server.
- Trackers and custom code start only after a visitor accepts analytics cookies.
- Backups leave out picture files, products, leads, orders and activity history. Only Page SEO changes can be undone.
- Picture uploads up to 10 MB; hosting services such as Vercel refuse requests over about 4.5 MB, and backup imports are limited to 3.8 MB.
- Run `npm run db:migrate` (migration `0004`) before this version serves traffic.

## Automation (`/automation`)

| Page | What it does |
|---|---|
| New post | Write once for several accounts, give a platform its own wording, add up to 10 pictures, preview, then approve or send for approval |
| Posts | Drafts, waiting for approval, scheduled, published and rejected; approve many at once; import a CSV of up to 100 posts |
| Queue, Calendar | What goes out when; weekly posting times for "add to queue"; move, cancel, retry or send now |
| Repeating | Daily, weekly or monthly schedules that take turns through approved posts |
| Results | Published and failed counts, engagement, enquiries each post brought, best times, CSV download |
| Content, Emails | Blog and product page drafts with approval; the email wording buyers receive, per category |
| Accounts, Settings | Tokens and connection tests, pause switch, approval rule, retries, notices, alerts, weekly report, verified claims, system check, error log, automatic drafts from new articles |

- The company has one account per platform. All three categories post to it, and there is one timetable of posting times.
- Nothing is sent without approval. By default only the owner can approve. Editing a post withdraws its approval.
- Rate limits and failures that certainly published nothing are retried after 5 minutes, 15 minutes, 1 hour and 4 hours. An unclear failure is never retried, so a post is not sent twice.
- A post more than 24 hours late is not sent (changeable), so a stopped scheduler cannot flood the pages later.
- Times are Pakistan time. Pictures are stored in the database (JPEG, resized in the browser, 4 MB limit). Video is not supported.
- Google Business Profile is always copy and paste.
- Post numbers are collected every hour for 30 days after publishing, and on request with "Get latest numbers". Facebook: views, clicks, likes, comments, shares (token needs `read_insights`). Instagram: views, likes, comments, shares (views and shares need `instagram_manage_insights`). Meta can be late; its Instagram guide says up to two days. LinkedIn, Google and posts made by hand are typed in.
- After updating the code run `npm run db:migrate` against that database **before** the new version serves traffic.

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

1. Use a server with a persistent disk (quote attachments are kept in `data/uploads`) and a Postgres database. Serverless hosts need file storage added first; social pictures are already in the database.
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

- Minimum order, sample time, lead time and price range for each category (Admin > Settings). The seeded values are placeholders. The contact email and WhatsApp number start from `src/config/site.ts` and are changed once for the whole website in Admin > Settings.
- Leather opening screen pictures are in `public/hero/` (jacket, belt, wallet, rocks); replace a file to change a picture. The wallet and belt pictures had their original marks replaced with the Musab "M"; the belt was cut from a design mock-up, so a clean photo of it would look sharper. The leather site header uses `public/logo-musab-mono.png`, a white and grey version of the logo.
- Surgical pictures are in `public/surgical/` (scissors, forceps, tweezers, holder): the supplied pictures with the Musab logo added (`scripts/brand_scissors.py`, `scripts/brand_instruments.py`; the scissors had another brand name, which was removed). Make sure you may use them, or swap in photos of your own instruments.
- Real product photos: upload them under Admin > Products. Factory photos go in `public/factory/<site>/`.
- Process and "about" wording for each site (`src/config/businesses.ts`).
- A privacy policy page, reviewed for GDPR.
- Surgical: no certification or medical claims until they are held. Certification words are blocked (Automation > Settings > Verified claims).

## Where things are

| Path | Contents |
|---|---|
| `src/config/businesses.ts` | The three categories: starting products, product types, defaults |
| `src/db/schema.ts`, `drizzle/` | Database tables and migrations (`npm run db:generate` after changes) |
| `src/lib/` | Leads, orders, products, follow-ups, publishers, AI, reports |
| `src/app/page.tsx`, `src/components/hub/` | Front page with the three doors |
| `src/app/clothing/` | Clothing pages |
| `src/app/sites/[site]/` | Pages shared by the three sections (reached through `src/middleware.ts`) |
| `src/app/admin/` | Admin panel |
| `src/app/seopanel/`, `src/lib/seo/`, `src/components/seo*` | SEO panel and how its changes reach the website |
