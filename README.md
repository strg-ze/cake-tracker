# Andrea's Cakes

Internal app for orders, baking and deliveries. Not customer-facing.
Built with **Vite + React**, plain **JavaScript** and plain **CSS**, using **Supabase** for the database and logins, hosted on **Vercel**.

## What each piece is

- **React** draws the screens. Each screen is a function that returns HTML-like code (JSX). `useState` holds values that can change (what's typed, which button is picked); when one changes, React redraws that part of the screen. `useEffect` runs code after the screen shows, e.g. loading orders from the database.
- **Vite** is the tool that runs the app on your computer (`npm run dev`) and bundles it into plain files for the web (`npm run build` makes the `dist/` folder).
- **React Router** gives each screen its own address: `/`, `/login`, `/orders/new`. The list is in `src/App.jsx`.
- **Plain CSS**: all styling is in `src/index.css`. Elements get a `className`, e.g. `className="card"`, and `.card { ... }` in the CSS styles it. All colours are variables at the top of that file, so changing the colour scheme later is a few lines.
- **Supabase** is the database (Postgres) plus logins. The tables and security rules are in `supabase/migrations/`.
- **PWA** means it can be added to a phone's home screen and opens full-screen. That comes from `public/manifest.webmanifest` and the icons in `public/`.
- **Vercel** hosts it and redeploys every time you push to GitHub. `vercel.json` tells Vercel to send every address to the app, so reloading on `/orders/new` doesn't give a 404.

## Files that matter

```
index.html                     the one HTML page; React fills in <div id="root">
src/main.jsx                   starting point: loads the CSS and draws <App />
src/App.jsx                    which page shows at which address + the login check
src/index.css                  all the styling (colours at the top)
src/components/Layout.jsx      sidebar (laptop/tablet) / bottom bar (phone)
src/pages/LoginPage.jsx        sign-in screen
src/pages/BoardPage.jsx        Orders screen: tiles, status tabs, 3 day columns, cards
src/pages/NewOrderPage.jsx     quick order entry (with saved-customer search)
src/pages/ProductsPage.jsx     products + prices (owner only)
src/lib/profile.js             who is signed in (name, owner/helper)
src/lib/supabase.js            the connection to Supabase
src/lib/dates.js               date helpers in Philippine time, peso formatting
src/lib/constants.js           status names, delivery areas, customer types
supabase/migrations/           database SQL (run in the Supabase SQL Editor)
public/                        icons + manifest
vercel.json                    hosting setting for Vercel
.env.example                   template for your Supabase keys
```

## The screens

- **Orders (`/`)**: three tiles at the top (orders due today, orders due this month, cakes in stock). Cancelled orders aren't counted. The stock tile stays at 0 until stock tracking is built. Under that are the status tabs (All, Confirmed, Baking, Ready, Done, Cancelled), with counts for the 3 days on screen. Then there are 3 day columns. ◀ / ▶ move by a day and **Today** jumps back. On a phone, swipe sideways between days. Each card shows the box number big, pickup/delivery, time, area, customer, cakes, design, total and balance. The dark button moves the order along (Start baking → Mark ready → Picked up / delivered), and ↩ undoes a step. **Cancel order** asks first. Cancelled orders are kept and only shown in the Cancelled tab, where **Restore order** brings them back. The screen refreshes itself every 30 seconds.
- **New order (`/orders/new`)**: name, customer type, tap a flavor then a size (tap again for more cakes), day, morning/afternoon, pickup/delivery + area, design, and any payment received. After saving, it shows the order number huge so you can write it on the box.
  - **Saved customers:** start typing a name and matching customers drop down. Tap one and their type, phone, pickup/delivery, area and address are filled in, all still editable. Whatever is on the order when you save becomes their saved details for next time. A name that isn't on the list is saved as a new customer.
- **Products (`/products`, owner only):** helpers don't see it in the menu, and the database blocks them anyway. **+ Add a product**: pick or type a flavor, type a size (`8"`, `Rectangle`, `Tray (70 pcs)`...), and enter the prices. If you leave Returning or Reseller empty, it uses the Regular price. Change a price and a **Save prices** button appears. **Hide** takes an item off the New order screen without deleting it, so old orders still show it. Tap a size name, or **Rename** next to a flavor, to fix its name.

## 1. Database: new SQL steps

Your Supabase project already has `0001` and `0002`. Run these once each, in order: Supabase > **SQL Editor > New query**, paste it in, then **Run**.

- **`0003_cancelled_status.sql`** adds the "cancelled" status. Without it, the Cancel button gives an error.
- **`0004_real_products.sql`** swaps the made-up cakes for the real menu (first part). For now, Returning and Reseller get the same price as Regular. Change them later in the `prices` table (Supabase > Table Editor) or in this file. After this, add and edit products on the **Products** page in the app.
- **`0005_customer_details.sql`** lets customers remember pickup/delivery, area and address.

(Setting up a brand-new Supabase project? Run 0001 to 0005 in order, turn off public sign-ups under Authentication > Sign In / Providers, add users under Authentication > Users, and make your mom the owner. Those steps are the same as before.)

## 2. Run it on your computer

You need Node.js 20 or newer.

```bash
npm install                # downloads the libraries into node_modules/
cp .env.example .env.local # then open .env.local and paste your URL and publishable key
npm run dev                # starts the app at http://localhost:5173
```

The keys are the same values as before. Only the names changed: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Vite only passes variables that start with `VITE_` to the app.

Other commands: `npm run build` checks that everything compiles, the same way Vercel does. `npm run lint` finds common mistakes.

## 3. Replace the old Next.js files in the repo

In your local copy of `strg-ze/cake-tracker`:

```bash
git rm -r -q .             # removes all the old tracked files (your .env.local stays)
rm -rf .next node_modules next-env.d.ts   # leftovers from the Next.js version
# now copy everything from this folder into the repo folder (including the
# hidden files .gitignore and .env.example), then:
npm install
npm run dev                # check it works locally first
git add -A
git commit -m "Switch to Vite + React (plain JS/CSS)"
git push
```

## 4. Update Vercel (one time)

The Vercel project is still set up for Next.js. Change three things:

1. **Settings > Build and Deployment > Framework Preset**: change it to **Vite**. The build command becomes `npm run build` and the output folder becomes `dist`, which Vercel fills in for you.
2. **Settings > Environment Variables**: add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` with the same values as before. You can delete the old `NEXT_PUBLIC_...` ones.
3. Push, or click **Redeploy** on the latest deployment. Env variables are baked in when the app is built, so a redeploy is needed after changing them.

## Notes and trade-offs

- **No server code.** Everything runs in the browser and talks straight to Supabase. Security comes from Supabase's Row Level Security rules, so signed-out people can't read anything even though the keys are in the app.
- **No offline mode yet.** The app needs internet to load and save.
- **Order numbers** are made by the database when an order is saved: the day of the pickup/delivery date + that day's count (`24-07`).
- **Known limits:** orders can't be edited yet (fix mistakes in the Supabase Table Editor). Customers are matched by exact name. Saving is 4 separate steps, so a dropped connection mid-save can leave an order without its cakes.
- **Colours are placeholders.** Change the variables at the top of `src/index.css`.
