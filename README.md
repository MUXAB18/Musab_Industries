# Musab Clothing Industries website

Next.js 15 (App Router) full-stack site: React front end with a 3D garment viewer (three.js), plus a quote API and a password-protected admin inbox.

## Run
```bash
npm install
cp .env.example .env.local   # then set ADMIN_PASSWORD and ADMIN_SECRET
npm run dev                  # http://localhost:3000
npm run build && npm start   # production
```

## Where things are
- `src/config/site.ts` company facts (email, minimum order, lead times). Values marked ASSUMED are placeholders to confirm.
- `src/lib/garment.ts` procedural 3D tee geometry and fabric textures.
- `src/app/api/quote/route.ts` quote endpoint (validation, honeypot, rate limit).
- `src/lib/quotes.ts` storage in `data/quotes.json`. Move to Postgres for multi-server hosting.
- `/admin` quote inbox (login with ADMIN_PASSWORD).
