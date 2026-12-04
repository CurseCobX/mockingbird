# Mockingbird Deployment & Setup Checklist

## 1. Supabase Setup
1. Create a new Supabase project.
2. Open **SQL Editor** and execute [`supabase/schema.sql`](supabase/schema.sql).
   - This creates `users`, `tests`, `attempts`, and `notebook_bookmarks` with RLS enabled.
   - It also creates the private Storage bucket `test-assets` (`public = false`).
3. Verify in **Storage** -> **Buckets** that `test-assets` exists and is marked **Private** (not public).
4. Copy **Project URL** (`SUPABASE_URL`) and **Service Role Key** (`SUPABASE_SERVICE_ROLE_KEY`) from **Project Settings -> API**.

## 2. Google OAuth Setup
1. Go to **Google Cloud Console -> APIs & Services -> Credentials**.
2. Configure the **OAuth consent screen** (External, add your test users if in Testing mode).
3. Create an **OAuth 2.0 Client ID** (Web application).
4. Add **Authorized redirect URIs**:
   - Local dev: `http://localhost:3000/auth/google`
   - Production: `https://<your-vercel-domain>/auth/google`
5. Copy **Client ID** (`NUXT_OAUTH_GOOGLE_CLIENT_ID`) and **Client Secret** (`NUXT_OAUTH_GOOGLE_CLIENT_SECRET`).

## 3. FamPay Paywall & Google Apps Script Setup (`harshit0616t@gmail.com`)
1. `apps/web/public/fampay-qr.png` is preloaded with the live FamPay UPI QR image.
2. Minimum unlock payment is strictly **₹250** (`MIN_PRICE=250` — payments below ₹250 are rejected by `/api/confirm-payment`). Set `FAMPAY_UPI_ID` and a strong `WEBHOOK_SECRET` in Vercel Environment Variables.
3. Open [Google Apps Script](https://script.google.com) signed in as **`harshit0616t@gmail.com`** and paste [`scripts/google-apps-script-fampay.gs`](scripts/google-apps-script-fampay.gs) into `Code.gs`.
4. Under **Project Settings -> Script Properties**, set:
   - `MOCKINGBIRD_URL`: `https://mocking-bird-ivory.vercel.app` (or your custom domain)
   - `WEBHOOK_SECRET`: exact match of Vercel's `WEBHOOK_SECRET`
   - `MIN_PRICE_INR`: `250`
5. Run `installOneMinuteTrigger()` once to authorize Gmail + `UrlFetchApp` and auto-verify UTRs every 1 minute (`POST /api/confirm-payment` with `Authorization: Bearer <WEBHOOK_SECRET>` and `{ "utr": "<12-digit-utr>", "amount": 250 }`).

## 4. Vercel Auto-Deploy Setup (Git-Linked to `CurseCobX/mockingbird`)
1. Vercel project `mocking-bird` (assigned `https://mocking-bird-ivory.vercel.app` — both `mockingbird.vercel.app` and `mocking-bird.vercel.app` are already in use globally by other Vercel accounts) is configured via root `vercel.json` (`pnpm install`, `pnpm build`, `outputDirectory: apps/web/.vercel/output`, `framework: null`).
2. In **Vercel -> Project Settings -> Git**, connect `CurseCobX/mockingbird` (Production Branch: `main`) after authorizing the Vercel GitHub App on the private repo so every `git push origin main` auto-deploys without manual pushes.
3. In **Vercel -> Project Settings -> Deployment Protection**, disable Vercel Authentication on Production (keep Preview-only or Off) so students' Google OAuth and the `harshit0616t@gmail.com` Apps Script webhook are not gated by a Vercel login wall.
4. Add all environment variables from `.env.example` in **Vercel -> Project Settings -> Environment Variables** (Production & Preview) and redeploy.

## 5. Credits & Support
- Built & maintained by **Lumination Spectre** (fellow JEE aspirant) — Support email: `subbyshoot@gmail.com`.
- Built directly on top of [`TheMoonVyy/pdf2cbt`](https://github.com/TheMoonVyy/pdf2cbt) (AGPL-3.0-or-later, `LICENSE` preserved).

## 6. Admin Test Publishing
1. Ensure your Gmail is listed in `ADMIN_EMAILS`.
2. Sign in with Google and visit `/admin`.
3. Upload a `pdf2cbt` Test `.zip` (with `data.json` + `{Section}__--__{secQueId}__--__{part}.png`) and `pdf2cbt_answer_key.json`.
4. Verify:
   - `GET /api/tests/<id>` never contains `answer` or `answer_key_json`.
   - `/api/asset/<testId>/<filename>` returns PNGs with `Cache-Control: private, max-age=3600` only when authenticated & paid.
