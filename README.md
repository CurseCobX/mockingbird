# Mockingbird — Private JEE CBT & Quizrr-Grade Analytics Platform

Mockingbird is a private, Vercel-hosted JEE CBT platform built on top of [`TheMoonVyy/pdf2cbt`](https://github.com/TheMoonVyy/pdf2cbt), pairing NTA's authentic exam interface with Quizrr-style telemetry analytics, an Apple iOS 26 Liquid Glass dashboard, cross-device Mistake Notebook, Peer Benchmarks, and an automated FamPay UPI paygate.

## Credits & Support

- **Maintained & Curated by:** **Lumination Spectre** (fellow JEE aspirant)
- **Payment / Access Support:** [`subbyshoot@gmail.com`](mailto:subbyshoot@gmail.com) (listed on `/unlock` and app footers if a student gets stuck after paying)
- **Payments Verification Mailbox:** `harshit0616t@gmail.com` via Google Apps Script ([`scripts/google-apps-script-fampay.gs`](scripts/google-apps-script-fampay.gs))
- **Core CBT Engine Attribution:** Built on [`TheMoonVyy/pdf2cbt`](https://github.com/TheMoonVyy/pdf2cbt) under [`LICENSE`](LICENSE) (AGPL-3.0-or-later).

## Key Features

- **Google OAuth + FamPay ₹250 Paygate (`/unlock`):** Encrypted HTTP-only sessions via `nuxt-auth-utils`, duplicate-UTR protection, and minimum ₹250 payment enforcement (`MIN_PRICE=250`) in `POST /api/confirm-payment`.
- **Admin ZIP + Answer Key Publisher (`/admin`):** Extracts `pdf2cbt` `.zip` archives (`data.json` + multi-part question PNGs) into private Supabase Storage (`test-assets`), keeping `answer_key_json` server-side only.
- **Server-Backed CBT Runner (`/test/[testId]` & `/test/retest`):** NTA 5-state palette, MCQ/MSQ/NAT/MSM inputs, `testLogs` telemetry, 15-second local draft recovery, and 3 switchable mid-test themes (**NTA Classic**, **Apple Glass iOS 26**, **Gay UI Pride Mode**).
- **Quizrr+ Analytics (`/analysis/[attemptId]`):** Server-graded scoring, Peer Rank & Percentile, Score Potential & interactive What-If simulator, 4 Quizrr attempt buckets, 30-minute stamina & late-stage fatigue detection, Question Journey (`Wrong Attempt, Previously Correct`), Peer Ghost Stats, and Liquid Glass Scorecard PNG export.
- **Home Dashboard (`/dashboard`), Mistake Notebook (`/notebook`), Opt-In Leaderboard (`/leaderboard`).**

## Deployment

See [`SETUP_CHECKLIST.md`](SETUP_CHECKLIST.md) and [`vercel.json`](vercel.json) for Supabase schema setup (`supabase/schema.sql`), Google OAuth redirect URIs, Git-linked Vercel deployment (`https://mocking-bird-ivory.vercel.app`), and Google Apps Script configuration for `harshit0616t@gmail.com`.
