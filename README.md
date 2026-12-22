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
src/pages/StockPage.jsx        stock of finished cakes
src/pages/SellPage.jsx         in-store sales (tubs, walk-ins)
src/pages/SummaryPage.jsx      cakes sold + sales by day / week / month (owner only)
src/lib/profile.js             who is signed in (name, owner/helper)
src/lib/supabase.js            the connection to Supabase
src/lib/dates.js               date helpers in Philippine time, peso formatting
src/lib/labels.js              box labels ("M. Santos")
src/lib/constants.js           status names, delivery areas, customer types
supabase/migrations/           database SQL (run in the Supabase SQL Editor)
public/                        icons + manifest
vercel.json                    hosting setting for Vercel
.env.example                   template for your Supabase keys
```

## The screens

- **Orders (`/`)**: three tiles at the top (orders due today, orders due this month, cakes in stock). Cancelled orders aren't counted. Under that are the status tabs (All, Confirmed, Baking, Ready, Done, Cancelled), with counts for the 3 days on screen. Then there are 3 day columns. ◀ / ▶ move by a day and **Today** jumps back. On a phone, swipe sideways between days. Each card shows the box label (e.g. M. Santos) big, pickup/delivery, time, area, customer, cakes, design, total and balance. The dark button moves the order along (Start baking → Mark ready → Picked up / delivered). The ↩ button next to it moves the order back one step and shows where it's going (e.g. ↩ Baking). If a ready cake gets handed to a different customer on a busy day, tap ↩ on the order that lost its cake so it goes back to Baking. **Cancel order** asks first. Cancelled orders are kept and only shown in the Cancelled tab, where **Restore order** brings them back. The screen refreshes itself every 30 seconds.
- **Pre-order (`/orders/new`)**: orders for a later day, which show up on the day board. Big cakes and tubs are both here. To hide tubs from Pre-order, set `TUBS_IN_PREORDERS` to false in `src/lib/constants.js`. You fill in the name, customer type, then tap a flavor then a size (items with only one size, like the tubs, are added in one tap; tap again for more), day, morning/afternoon, pickup/delivery + area, design, and any payment received. After saving, it shows the box label huge so you can write it on the box.
  - **Reseller reminder:** a reseller order with fewer than 10 tubs shows a yellow reminder. It doesn't block saving. Tubs are products in the Tubs category.
  - **Saved customers:** start typing a name and matching customers drop down. Tap one and their type, phone, pickup/delivery, area and address are filled in, all still editable. Whatever is on the order when you save becomes their saved details for next time. A name that isn't on the list is saved as a new customer.
- **Sell (`/sell`):** in-store sales for walk-ins. There's no date and nothing goes on the day board. Pick the customer type, tap the tubs (or any other cake in stock), and pick Cash/GCash/Bank. For cash, type what they handed over to see the change. Then **Save sale**. It records the sale and the full payment, and takes the items out of stock. Each button shows how many are left. The **Today** list shows every in-store sale and the day's total. Resellers get the same 10-tub reminder.
- **Stock (`/stock`):** extra finished cakes on hand, for walk-ins. Pre-order cakes don't go through stock. It has two tabs, **Tubs** and **Big cakes**, plus a search box. When a batch comes out of the oven, tap **+ Add baked cakes**, set how many of each with − / + or by typing (you can switch tabs while doing it), then tap **Save** once. Each row also has **− Sold** and **− Written off** (spoiled, eaten by family, given away). The owner also gets **Fix count**, for when the real number is different. Each tap is saved as one entry, and the count is all entries added up. **Today's changes** is a fold-out list (tap to open) showing every change with who made it. Inside it, **↩ Undo all today** clears all of today's stock changes in one go. It asks first and says how many changes it will undo. Each line in the Today list also has its own **Undo**. For a helper, both only undo their own entries from today. The owner's undo everyone's. Entries made by the Sell screen can't be undone here, because the sale would stay recorded. Sales on the Sell screen take items off stock by themselves, so use **− Sold** only for sales made outside the app.
- **Summary (`/summary`, owner only):** pick **Day**, **Week** (Monday to Sunday) or **Month**, and use ◀ / ▶ for earlier periods. It shows cakes sold, total sales in pesos, pre-orders vs in-store, and a best-seller list. Pre-orders count once they're marked Done, on their pickup/delivery day, and cancelled orders don't count. **− Sold** taps on the Stock page add to the cake count but not to the pesos, because they have no price. To let helpers see it, set `SUMMARY_OWNER_ONLY` to false in `src/lib/constants.js`.
- **Products (`/products`, owner only):** helpers don't see it in the menu, and the database blocks them anyway. It has **Tubs** and **Big cakes** tabs, like Stock. **+ Add a tub** / **+ Add a big cake** adds to the tab you're on, and renaming never moves an item to the other tab. To add one, pick or type a flavor, type a size (`8"`, `Rectangle`, `Tray (70 pcs)`...), and enter the prices. If you leave Returning or Reseller empty, it uses the Regular price. The list just shows prices. Tap **Edit** on an item to change its prices, **Rename** it, or **Hide**/**Show** it, then tap **Save** or **Cancel**. **Rename flavor** shows while you're editing one of that flavor's items. The search box filters by flavor or size (`ube 8`). **Hide** takes an item off the New order screen without deleting it, so old orders still show it.

## 1. Database: new SQL steps

Your Supabase project already has `0001` and `0002`. Run these once each, in order: Supabase > **SQL Editor > New query**, paste it in, then **Run**.

- **`0003_cancelled_status.sql`** adds the "cancelled" status. Without it, the Cancel button gives an error.
- **`0004_real_products.sql`** swaps the made-up cakes for the real menu (first part). For now, Returning and Reseller get the same price as Regular. Change them later in the `prices` table (Supabase > Table Editor) or in this file. After this, add and edit products on the **Products** page in the app.
- **`0005_customer_details.sql`** lets customers remember pickup/delivery, area and address.
- **`0006_inventory.sql`** adds the stock features: the Written off reason and Undo for helpers.
- **`0007_cakes_in_a_tub.sql`** adds the Cakes in a Tub items with regular and reseller prices. It only adds items. Your Products page edits aren't overwritten, and the big cakes aren't touched.

- **`0008_product_category.sql`** saves on each product whether it's a **tub** or a **big cake**, so the Tubs / Big cakes tabs don't depend on the size name. Run it after 0007. The app needs it, so pages will show an error about `category` until it's run.

Don't re-run `0004` now that you edit products in the app. It would reset prices and hide anything that isn't in its list.

(Setting up a brand-new Supabase project? Run 0001 to 0008 in order, turn off public sign-ups under Authentication > Sign In / Providers, add users under Authentication > Users, and make your mom the owner. Those steps are the same as before.)

## Logins (usernames)

People sign in with a **username** and password. Supabase needs an email for every account, so the app quietly turns the username `andrea` into `andrea@staff.andreascakes.app`. No email is ever sent there. If you type something with an `@`, it's used as a normal email, so old email logins keep working. The ending is set in `USERNAME_DOMAIN` in `src/lib/constants.js`.

**Add a user** (your mom, the helper):
1. Supabase > **Authentication > Users > Add user > Create new user**.
2. Email: the username + `@staff.andreascakes.app`, e.g. `andrea@staff.andreascakes.app`. Password: whatever she'll type. Tick **Auto Confirm User**, since no confirmation email could arrive anyway.
3. To make someone the owner, run this in the **SQL Editor**:
   ```sql
   update profiles set role = 'owner', name = 'Andrea'
   where id = (select id from auth.users where email = 'andrea@staff.andreascakes.app');
   ```
   Everyone else stays a helper. You can also set a nicer `name` for the helper the same way, without the role part.

**Keep sign-ups off:** **Authentication > Sign In / Providers**, then make sure **Allow new users to sign up** is turned off. If it's on, anyone who finds the app's address could make their own account and see every order.

**Forgot password:** there's no reset email for username accounts. Go to **Authentication > Users**, click the user, and set a new password there.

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
- **Box labels:** each order is labelled with the customer's first initial and last name, e.g. `M. Santos` (`M. Dela Cruz` for Maria Clara Dela Cruz). This label is written on the box and shown big on each card. If two orders on the same day would get the same label, the one entered later gets a number (`M. Santos 2`), so a label never changes once written. The code is in `src/lib/labels.js`. The database still makes a number like `24-07` for each order, but it's not shown.
- **Known limits:** orders can't be edited yet (fix mistakes in the Supabase Table Editor). Customers are matched by exact name. Saving is 4 separate steps, so a dropped connection mid-save can leave an order without its cakes.
- **Colours are placeholders.** Change the variables at the top of `src/index.css`.
