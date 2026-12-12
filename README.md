# Jalaram Khakhra OMS: frontend

Order management app for a khakhra business: orders, customer khata, payments, products
and stock, profit, and bills on WhatsApp. It is built mainly for one person, an owner over
50 who works on his phone, so it is phone first, quick to use, and in Gujarati, Hindi and
English.

- **What the app does:** [docs/FEATURES.md](docs/FEATURES.md)
- **What's next:** [docs/ROADMAP.md](docs/ROADMAP.md)
- **Live:** https://jalaram-khakhra-oms-fe.vercel.app (Vercel, deploys from `main`)

Related repos:

| Repo | What | Hosted on |
|---|---|---|
| `jalaram-khakhra-oms-fe` (this) | Next.js app | Vercel |
| `jalaram-khakhra-oms-be` | FastAPI + Postgres (Supabase) | Vercel |
| `jalaram-khakhra-oms-be` → `whatsapp/` | Sends bills from the shop's WhatsApp number | Render |

---

## Tech

- **Next.js 16** (App Router, Turbopack), **React 19** with the React Compiler lint rules
- **Tailwind CSS v4** (container queries, `@utility`), shadcn/ui, vaul drawers
- **TanStack React Query v5** for all server data
- **motion** (`motion/react`) for animations; **react-icons** through `components/icons.js`
- **recharts** for charts
- Custom i18n (`lib/i18n`), with Noto Sans Gujarati and Devanagari through `next/font`

## Run it

```bash
npm install
npm run dev            # http://localhost:3000
```

### Test on phones over home Wi-Fi

```bash
# backend (in "oms backend"):  uvicorn main:app --host 0.0.0.0 --port 8000
NEXT_PUBLIC_API_URL=http://<PC-IP>:8000 npx next dev -H 0.0.0.0 -p 3000
```

Then open `http://<PC-IP>:3000` on the phone. The backend allows `192.168.x.x` and `10.x`
origins on port 3000, and `next.config.mjs` lists them in `allowedDevOrigins`.
Over plain `http://`, phones cannot share files, so "send bill" falls back to saving the PDF.

### Environment

Local: `.env.local` (copy `.env.local.example`), loaded by Next.js itself. Production: Vercel
project env vars (see `.env.production.example`); real env files are never committed.

`next.config.mjs` refuses to run locally if `NEXT_PUBLIC_API_URL` is not this PC or the home
network, and fails the Vercel build if it points at a local address.

Images: in development the backend stores uploads on disk and serves them at
`http://localhost:8000/uploads/...`. `next.config.mjs` allows those for `next/image` (and the
backend host from `NEXT_PUBLIC_API_URL`) only when not on Vercel; production keeps the
Supabase storage host.

| Variable | Used for |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend URL (baked into the bundle at build time) |
| `OMS_PDF_TOKEN_SECRET` | Same value as the backend; protects `/invoice-pdf` (the page the backend prints to PDF). Local and production values differ |
| `CHROME_PATH` | Local only: installed Chrome for `/api/render-pdf` |
| `TRANSLATE_API_KEY` | Sarvam AI key, **only** for `npm run translate` on your PC. Never use a `NEXT_PUBLIC_` name and never add it to Vercel |

## Folder map

```
app/
  (auth)/login                 login + language picker
  (dashboard)/page.js          Home (KPIs, charts, waiting orders)
  (dashboard)/orders           Orders | Customers tabs, order screen (= bill), new/edit order
  (dashboard)/customers/[id]   customer khata
  (dashboard)/products         products + stock (inventory redirects here)
  (dashboard)/profit           owner only
  (dashboard)/settings         business, profile, Shop WhatsApp (owner)
  (dashboard)/template.js      page transition
  invoice-pdf                  print layout the backend turns into the PDF
components/
  premium.jsx                  KpiCard, HeroCard, InsetList, ListRow, Dot, SectionLabel
  charts/                      OrderStatusChart (ring), MonthlySalesChart (bars)
  orders/ customers/           cards, PaymentSheet, CustomerSheet, quick actions
  whatsapp/WhatsAppConnect     QR / pairing-code card
  motion/                      MotionProvider, FadeInItem, AnimatedNumber, re-exports
  BottomNav, app-sidebar, LanguageSwitch, icons.js
hooks/   useOrders (queries + mutations), useWhatsApp, useInventoryItems, ...
lib/     API clients (orders, customer, whatsapp, ...), format, stock, haptics, nav, i18n/
scripts/translate.mjs          Gujarati/Hindi generator (Sarvam AI)
```

## Translations

All screen text lives in `lib/i18n/en.js`. Never hard-code words in components; use
`const t = useT(); t("orders.title")`. Placeholders look like `{name}`.

1. Add or change English lines in `en.js`.
2. Run `npm run translate`. Only new or changed lines go to Sarvam (`sarvam-105b`, chat
   endpoint, with a prompt describing the app). Results are cached in `translate-cache.json`.
3. Read the new lines in `gu.js` / `hi.js`. Put fixes in `overrides.gu.js` / `overrides.hi.js`;
   overrides always win. Run `npm run translate` again to merge (it sends 0 characters).

Rules used so far:
- "kg" is "કિલો" / "किलो".
- Cost price is "પડતર" / "लागत".
- WhatsApp's own menu names (Linked devices…) stay in English.
- `gu.js` and `hi.js` are generated: don't edit them by hand.

## Design rules

- **Light, quiet, premium:** white cards, thin borders (`border-black/[0.06]`), soft coloured
  icon chips, colour only for status dots. No dark-filled cards, pastel gradient tiles or
  emoji greetings.
- **Glass** (`glass`, `glass-bar`, `glass-lens`) only on floating chrome: bottom bar, header,
  segmented controls.
- **Big touch targets** (44–56px), at least 15–16px text, and inputs of 16px or more (so iOS
  doesn't zoom).
- **Animations:** spring `layoutId` pills for selection, `FadeInItem` for lists,
  `AnimatedNumber` for money, `icon-chip` / `icon-wiggle` utilities for icons. Always
  respect reduced motion (`MotionConfig reducedMotion="user"` plus the CSS fallback).
- **Haptics:** `haptic("tap" | "select" | "success" | "warning" | "error")` from `lib/haptics`.
- Check every change at **320px**, a phone, a Fold and a desktop, in all three languages.

## Checks before pushing

```bash
npx eslint .                       # 0 errors
npx next build                     # must compile
```

Push to `main`; Vercel deploys it.
