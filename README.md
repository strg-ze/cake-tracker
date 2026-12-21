# Andrea's Cakes

Internal app for orders, baking, deliveries, stock and sales. Not customer-facing.

## What each piece is

- **Next.js** is the framework. Each folder under `src/app/` is a page: `src/app/page.tsx` is `/`, `src/app/login/page.tsx` is `/login`. A file that starts with `"use client"` runs in the browser (it can use buttons, typing and state). Without it, the file runs on the server.
- **TypeScript** is JavaScript with types. `type Profile = { name: string; role: "owner" | "helper" }` tells the editor what shape the data has, so typos show up as red squiggles before you run anything. Files end in `.ts` / `.tsx` (`.tsx` = has JSX/HTML in it).
- **Tailwind** is styling with class names instead of CSS files. `className="p-4 text-lg bg-pink-600 rounded-xl"` means padding 4, large text, pink background, rounded corners. Cheat sheet: https://tailwindcss.com/docs
- **Supabase** is the database (Postgres) plus logins. The tables and security rules are in `supabase/migrations/0001_initial_schema.sql`.
- **PWA** means it can be installed on a phone's home screen and opens full-screen. That comes from `src/app/manifest.ts` and the icons in `public/`.
- **Vercel** hosts it and redeploys every time you push to GitHub.

## Files that matter

```
src/app/layout.tsx          wraps every page (html, body, colors)
src/app/page.tsx            home screen (placeholder; becomes the day board)
src/app/login/page.tsx      sign-in screen
src/app/manifest.ts         makes it installable (PWA)
src/proxy.ts                runs before every page: keeps you signed in, sends signed-out people to /login
src/lib/supabase/client.ts  connects the browser to Supabase
supabase/migrations/        database tables + security rules
.env.example                template for your Supabase keys
```

## 1. Set up Supabase (about 10 minutes)

1. Go to https://supabase.com, sign in with GitHub, and click **New project**. Pick the region closest to the Philippines (Singapore). Save the database password somewhere.
2. When it's ready, open **SQL Editor > New query**, paste the whole of `supabase/migrations/0001_initial_schema.sql`, and click **Run**. You should see "Success. No rows returned".
3. Turn off public sign-ups, since only family/staff should have accounts: **Authentication > Sign In / Providers**, turn off **Allow new users to sign up**. Keep **Email** enabled.
4. Create the logins: **Authentication > Users > Add user > Create new user**. Add your mom, yourself, and later the helper. Tick **Auto Confirm User**.
5. Make your mom the owner. In **SQL Editor**, run (with her email):
   ```sql
   update profiles set role = 'owner', name = 'Andrea'
   where id = (select id from auth.users where email = 'HER_EMAIL_HERE');
   ```
   Everyone else stays `helper`. Run the same with your own email if you want owner access too.
6. Get your keys: **Project Settings > API Keys**, copy the **Publishable key** (starts with `sb_publishable_`). The **Project URL** is on the project's home page (or **Project Settings > Data API**). Don't use the secret key in this app.

## 2. Run it on your computer

You need Node.js 20 or newer (https://nodejs.org, LTS version).

```bash
npm install                # downloads the libraries into node_modules/
cp .env.example .env.local # then open .env.local and paste your URL and publishable key
npm run dev                # starts the app at http://localhost:3000
```

Sign in with one of the users you created. You should see "Hi Andrea! You're signed in as owner."

Useful commands: `npm run build` (checks everything compiles, same as Vercel does), `npm run lint` (finds common mistakes).

## 3. Push to GitHub

```bash
git init
git add .
git commit -m "Project setup"
git branch -M main
git remote add origin https://github.com/strg-ze/cake-tracker.git
git push -u origin main
```

`.env.local` and `node_modules/` are already in `.gitignore`, so your keys won't be uploaded.

## 4. Deploy on Vercel

1. Go to https://vercel.com, sign in with GitHub, click **Add New > Project**, and import the repo.
2. Before clicking Deploy, open **Environment Variables** and add the same two values from `.env.local`: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Click **Deploy**. You'll get a link like `your-app.vercel.app`. Every push to `main` redeploys automatically.

## 5. Install on the phone

Open the Vercel link in Chrome on the phone, sign in, then menu (three dots) > **Add to Home screen** / **Install app**. On iPhone/iPad it's Safari > Share > **Add to Home Screen**.

## Notes and trade-offs

- **No offline mode yet.** The app needs internet to load and save. Offline entry is possible later but adds complexity (syncing, conflicts).
- **Stock on hand is calculated, not stored.** The `inventory` view adds up `stock_movements`, so it can't get out of sync. The cost is a tiny bit of work on each read, which is nothing at this size.
- **Order numbers** are made automatically when an order is saved: day of the pickup/delivery date + that day's count (the 7th order due Dec 24 is `24-07`). If an order's date is changed later, it keeps its original number.
- **Second store:** every business table has `store_id` (default 1, "Main store"). No store screens yet.
- **Placeholder flavors/prices:** the `products` and `prices` tables start empty. Real list to be added.
