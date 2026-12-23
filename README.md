# SmartSpend: Personal Finance & Decision Assistant

React + TypeScript + Tailwind + Recharts, with optional Supabase (Auth + Postgres).
Every financial number comes from a deterministic engine (`src/lib/engine.ts`) covered by 25 automated tests.

## Run locally
```bash
npm install
npm run dev      # demo mode: data saved in your browser, sample data preloaded
npm test         # financial engine tests
```

## Enable accounts and cloud storage (Supabase)
1. Create a Supabase project and run `supabase/schema.sql` in the SQL editor (row level security: users only see their own row).
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## Deploy to GitHub Pages
1. The site is published from the `gh-pages` branch (Settings > Pages > Deploy from a branch). To rebuild: `npm run build`, then push the contents of `dist/` to `gh-pages`.
2. Optional CI: copy `docs/deploy.yml.example` to `.github/workflows/deploy.yml` (needs a token with workflow scope, or add it in the GitHub web UI) and set Pages Source to GitHub Actions.

## How decisions work
Bank balance is never treated as spendable. Unpaid essentials, unpaid bills and the remaining savings target are reserved once each; safe-to-spend is the lower of available cash and the flexible budget (income - rent - living - utilities - savings target). Suggested cuts only come from discretionary category budgets, never essentials.

## Install on a phone
- **PWA:** open the live site in Chrome/Safari and choose Install / Add to Home Screen.
- **Android app:** `npm run cap:sync` then `npm run android:open` (Android Studio), or use `docs/android-build.yml.example` to get an APK from GitHub Actions. For the Play Store build a signed AAB (Build > Generate Signed Bundle).
- **iPhone app:** on a Mac run `npm i -D @capacitor/ios@6.1.2 && npx cap add ios && npx cap open ios`.
- Store text and a privacy policy template are in `store/LISTING.md`.
