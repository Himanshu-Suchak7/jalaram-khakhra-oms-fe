# Roadmap

What is finished, what is being built now, and what comes next. Newest at the top of each
section.

## Done

| Area | What |
|---|---|
| Design | Phone-first redesign (320px to 1920px), native feel, liquid glass bars, micro-animations, haptics |
| Design | Premium light Home: KPI cards, order status ring, 12-month sales bars |
| Orders | Orders and Customers in one place; order screen is the bill; fast New Order screen |
| Money | Record money received (part payments, Cash/UPI/Cheque), balance due everywhere, customer khata |
| Products | Products and stock merged into one screen; add/remove stock with a reason |
| Profit | Rebuilt and translated: Today / Month / All time, received vs not received |
| Language | Gujarati, Hindi, English; Sarvam AI translation script plus hand-checked fixes |
| Icons | Moved from lucide-react to react-icons (real WhatsApp logo) |
| WhatsApp | Bill PDF attaches when shared from the phone (Share menu) |

## In progress: Phase A, bills from one shop WhatsApp number

Code is written; it needs the first live test and hosting.

- [x] WhatsApp service (`whatsapp/` in the backend repo): links the shop number like WhatsApp Web (Baileys); the login is
      stored in Postgres so restarts need no new scan
- [x] Backend: `/whatsapp/*` endpoints and a `whatsapp_messages` log of who sent what, with ticks
- [x] App: Shop WhatsApp card in Settings (QR or 8-letter code); one-tap send on the order
      screen with a "Sent by … ✓✓" history
- [ ] Run the migration `e5f6a7b8c9d0` on the live database
- [ ] First test: link the shop phone, send one bill to ourselves
- [ ] Host the `whatsapp/` service on Render (free) with a keep-alive ping; set `WA_GATEWAY_URL` and
      `WA_GATEWAY_SECRET` on the Vercel backend
- [ ] Optional: a WhatsApp alert to the owner when a bill fails to send

## Must fix before anything is public

These matter now and become serious once customers can reach the server (Phase B/C):

- [ ] `POST /products/{id}/min-stock` works **without login**: require admin
- [ ] Any logged-in user can **delete orders** and change order status: limit delete to admin;
      check rules for status changes
- [ ] Order and invoice numbers can **clash** when two orders are saved at the same moment:
      use a database sequence or a unique constraint with retry
- [ ] Two edit-order routes do the same job: keep one
- [ ] `create_admin.py` has a hard-coded admin name: read it from the command line
- [ ] Turn on Row Level Security for all tables in Supabase (new WhatsApp tables already have it)

## Next: Phase B, customer page (view only)

A private page for each shop, with no password: a personal link like `/s/abc123` sent once
on WhatsApp.

- Their orders and the status of each
- Every bill as a PDF
- Their khata: billed, paid and balance due
- **Pay with UPI** button with the amount filled in (`upi://pay?...`)
- Shows no stock levels, cost prices or other shops' data
- Backend: `customers.portal_token`, a separate public router with rate limits

## Then: Phase C, online ordering

1. The shop opens its link and sees products with photos and prices (no stock numbers or cost
   price). Prices can be per shop if needed.
2. Adds items in kg with + / − and places the order.
3. The order is saved as **Online – waiting for approval** and shows on Home and Orders with a
   badge.
4. WhatsApp to the owner: *"New order from Rasdhara Sweets: Methi 10 kg, Masala 5 kg… ₹4,200"*.
   WhatsApp to the shop: *"Order received"* with the summary.
5. The owner accepts it (can change kg or price), and it becomes a normal pending order.
6. When delivered, the bill PDF is sent automatically from the shop number.

Backend: `orders.source` (app / online), a new status `REQUESTED`, and approve/reject endpoints.

## Later ideas

- Phase D: when a shop sends "order" on WhatsApp, reply automatically with their link
- New shops sign up with a WhatsApp OTP
- Payment reminders for old balances (one at a time, owner approves)
- Translate Settings and Users
- Offline mode: take orders without internet and sync later
- Daily summary on WhatsApp for the owner (sales, money collected, low stock)
