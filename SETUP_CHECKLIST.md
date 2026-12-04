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

## 3. FamPay Paywall & Webhook Setup
1. Replace `apps/web/public/fampay-qr.png` with your real FamPay / UPI QR code image.
2. Set `MIN_PRICE` (e.g., `199`), `FAMPAY_UPI_ID`, and a strong `WEBHOOK_SECRET`.
3. Configure your SMS/notification forwarder (MacroDroid / Tasker / IFTTT / server listener) to POST to:
   - URL: `https://<your-vercel-domain>/api/confirm-payment`
   - Header: `Authorization: Bearer <WEBHOOK_SECRET>`
   - Body: `{ "utr": "<12-digit-utr>", "amount": 199 }`

## 4. Vercel Deployment
1. Import the private GitHub repository `mockingbird` into Vercel.
2. Configure Project Settings:
   - **Framework Preset**: `Nuxt.js` (or `Other`)
   - **Root Directory**: `.` (repository root)
   - **Install Command**: `pnpm install`
   - **Build Command**: `pnpm build`
   - **Output Directory**: `apps/web/.vercel/output` (Nitro `preset: 'vercel'` output)
3. Add all environment variables from `.env.example` in **Vercel -> Project Settings -> Environment Variables** (Production & Preview).
4. Deploy!

## 5. Admin Test Publishing
1. Ensure your Gmail is listed in `ADMIN_EMAILS`.
2. Sign in with Google and visit `/admin`.
3. Upload a `pdf2cbt` Test `.zip` (with `data.json` + `{Section}__--__{secQueId}__--__{part}.png`) and `pdf2cbt_answer_key.json`.
4. Verify:
   - `GET /api/tests/<id>` never contains `answer` or `answer_key_json`.
   - `/api/asset/<testId>/<filename>` returns PNGs with `Cache-Control: private, max-age=3600` only when authenticated & paid.
