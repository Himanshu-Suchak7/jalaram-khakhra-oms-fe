# Jalaram Khakhra OMS: what the app does

A plain-language guide to every screen. Written for the people who use the app every day
(the owner and staff) and for anyone who works on it.

The app is built **phone first**: it works from a 320px phone to a 1920px monitor. On phones
it feels like a native app, with a floating bottom bar, smooth animations and vibration
feedback. On laptops it shows a sidebar.

---

## 1. Languages

- **ગુજરાતી, हिंदी, English.** Switch from the language button at the top of the phone screen,
  in the sidebar, or on the login page. The choice is remembered on that device.
- Every screen is translated, including Settings and Users.
- Numbers and money always use Indian formatting (₹1,23,456).

## 2. Login

- Mobile number and password. Each user has a role: **Owner (admin)** or **Staff (user)**.
- Some things only the owner can see or do: Profit, Users, editing products, deleting
  payments, and linking the shop WhatsApp.

## 3. Home

A light, calm summary of the business:

| Card | What it shows | Tap it to |
|---|---|---|
| **Total sales** | Money from all delivered orders | Open orders |
| **Pending** | Orders waiting to be delivered | Open the "to deliver" list |
| **Delivered** | Delivered orders | Open orders |
| **Cancelled** | Cancelled orders | Open orders |
| **Money to collect** | Total still owed by customers, and by how many | Open customers who owe money |
| **Low stock** | Products low on or out of stock | Open those products |

Below the cards:
- **Orders by status:** a ring chart with the total in the middle.
- **Sales for the last 12 months:** bars, with the current month highlighted.
- **Waiting for delivery** (or the latest orders when nothing is pending).

## 4. Orders and Customers (one place)

The **Orders** tab has two parts: **Orders | Customers**.

### Orders list
- Search by customer, order number or phone.
- Filters: All, To deliver, Money due (each shows its count).
- Each order card shows the customer, amount, status and money still due.
- Quick buttons on the card: **Delivered** and **Receive money**.

### Order screen (the order *is* the bill)
- Items with kg and price, and the total, received and balance.
- **Mark delivered**: stock is taken out automatically.
- **Receive money**: enter the amount (or tap "Full ₹X") and pick Cash, UPI or Cheque.
  Part payments are fine: the order moves Not paid → Part paid → Paid.
  Each payment is listed with its date. Only the owner can remove a payment.
- **Send bill on WhatsApp**: see [section 8](#8-sending-bills-on-whatsapp).
- **Download PDF**, **Edit**, **Cancel** (only before delivery and before any payment),
  **Delete** (owner).

### New order (the big + button)
1. Pick the customer: recent customers come first. You can add a new customer right there.
2. Tap products to add them, then set kg with − / + (decimals allowed).
   The price per kg can be changed for this order.
3. The total stays visible at the bottom. Save to open the new order.

Editing follows the order's state: everything can be changed while pending, less after
delivery or payment, and nothing once cancelled.

### Customers and khata
- The list shows each customer's orders and balance due. Filter to "Money due".
- **Customer page (khata):** total billed, total paid and balance due, plus every order.
  Includes call and WhatsApp buttons, and "New order for this customer".
- Only the owner can edit or delete customers.

## 5. Products (products and stock together)

- One list for products and stock. Filters: All, Low stock, Out of stock.
- Each product shows stock in kg and its status (OK, Low, Out).
- **Add / remove stock** from the product's sheet, with a reason (for example, "accidentally
  added").
- The owner can add or edit products: name, price per kg, cost price, minimum stock and photo.

## 6. Profit (owner only)

- Switch between **Today, This month and All time**.
- **Profit on delivered orders**, split into **Received** (money already collected) and
  **Not received yet**.
- **Best product** and **best order**.
- **Profit by product** (kg sold, sales, margin %) and **profit by order**.
- A warning appears if some delivered orders are not counted because their cost price was
  missing.

## 7. Settings and Users

- **Settings:** business details (name, address, GST, UPI ID and UPI QR, tax and shipping
  rates), your profile and photo. The owner also sees **Shop WhatsApp** here.
- **Users (owner):** add staff, change passwords, remove users.
- Theme: **Light / Dark / Auto**. Changing it plays a circular reveal animation.

## 8. Sending bills on WhatsApp

There are two ways to send a bill. The app picks the right one automatically.

### A. From the shop's WhatsApp number (when Shop WhatsApp is connected)
- The owner links the shop's number **once**: **Settings → Shop WhatsApp → Connect**. Then:
  - On the shop's phone open WhatsApp → ⋮ / Settings → **Linked devices** → **Link a device**,
    and scan the QR.
  - If the QR is on that same phone, tap "Use a code instead", type the shop number, and
    enter the 8-letter code in WhatsApp under **Link with phone number instead**.
- After that, **every bill goes from the shop number, whoever taps Send** (owner or staff,
  phone or laptop). The PDF goes straight to the customer's WhatsApp with a short message.
- The order screen shows who sent it and WhatsApp's ticks, for example
  *"Sent by Papa · 6 Dec 4:10 pm · ✓✓ Seen"*.
- Bills sent this way also appear in the chats on the shop's phone.
- "Send from my phone" is still available under the button.

### B. From your own phone (when Shop WhatsApp is not connected)
- **Phones:** the Share menu opens with the bill PDF. Pick WhatsApp, then the customer.
- **If file sharing isn't possible** (for example a laptop): the PDF is saved and the
  customer's chat opens. Tap 📎 in WhatsApp to attach it.

> Use Shop WhatsApp only for bills to real customers, one at a time. Never send bulk
> messages: WhatsApp can block numbers that look like spam.

## 9. Product catalogue

For when a customer asks "what items do you have?".

- **Home → Send catalogue** (also on each customer's khata page, with the number filled in).
- Type a mobile number or start typing a customer's name and pick them. Tap **Send on
  WhatsApp**: the catalogue PDF goes from the shop number with a short message asking them
  to reply for rates. Without Shop WhatsApp, **Share from my phone** opens the share menu.
- **See catalogue** opens the PDF first.
- The PDF is in English and has **no prices and no stock**: a cover, every product with a big
  photo, its name and a short line about it, grouped by type (Khakhra, Spring Chakri,
  Mathiya & Puri, Patra, Candy Chikki), pack sizes, Bestseller/New tags, and a WhatsApp QR
  on every page.
- It is made fresh from the products list, and only re-made when a product, photo or the
  business details change. Otherwise the saved copy is sent instantly.
- The same number can get it at most once every 10 minutes (protects the shop number).
- The customer's khata shows when it was last sent and by whom.

## 10. Small things that make it feel native

- Vibration on taps, success and errors (on phones that support it).
- Sliding highlights in the bottom bar, sidebar, tabs and filters, and spring animations
  on pages and lists.
- Animated numbers, and icons that pop in and wiggle.
- Frosted "liquid glass" bars.
- Everything respects the phone's **Reduce motion** setting.
