# Mockingbird — Private JEE CBT & Deep Performance Analytics Platform

Mockingbird is a private, Vercel-hosted JEE CBT platform featuring an authentic NTA exam interface paired with deep telemetry analytics, an Apple iOS 26 Liquid Glass dashboard, cross-device Mistake Notebook, Peer Benchmarks, and an automated FamPay UPI paygate.

## Credits & Support

- **Created, Built & Curated by:** **Lumination Spectre** (fellow JEE aspirant)
- **Payment / Access Support:** [`subbyshoot@gmail.com`](mailto:subbyshoot@gmail.com) (listed on `/unlock` and app footers if a student gets stuck after paying)
- **Payments Verification Mailbox:** `harshit0616t@gmail.com` via Google Apps Script ([`scripts/google-apps-script-fampay.gs`](scripts/google-apps-script-fampay.gs), polling every 5 minutes)

## Key Features

- **Google OAuth + FamPay ₹99 Early-Bird Paygate (`/unlock`):** Encrypted HTTP-only sessions via `nuxt-auth-utils`, duplicate-UTR protection, and minimum ₹99 payment enforcement (`MIN_PRICE=99` to `dvlprharshit@fam`) in `POST /api/confirm-payment`.
- **Admin Command Center (Hidden 10s Hold + Passcode):** Unlimited-size direct-to-Supabase ZIP + Answer Key uploader (no 4.5 MB limit), test metadata editing, user paywall approvals, and attempt moderation.
- **Server-Backed CBT Runner (`/test/[testId]` & `/test/retest`):** NTA 5-state palette, MCQ/MSQ/NAT/MSM inputs, `testLogs` telemetry, background RAM question preloading, 15-second local draft recovery, and 3 switchable mid-test themes (**NTA Classic**, **Apple Glass iOS 26**, **Pride Mode**).
- **Deep Performance Analytics (`/analysis/[attemptId]`):** Server-graded scoring, JEE Main 300-Mark Percentile & AIR Predictor, Peer Rank & Distribution, Score Potential & interactive What-If simulator, 4 attempt buckets, Easy/Med/Hard matrix, 30-minute stamina & late-stage fatigue detection, Question Journey (`Wrong Attempt, Previously Correct`), Peer Ghost Stats, and Liquid Glass Scorecard PNG export.
- **Home Dashboard (`/dashboard`), Mistake Notebook (`/notebook`), Opt-In Leaderboard (`/leaderboard`).**

## Deployment

See [`SETUP_CHECKLIST.md`](SETUP_CHECKLIST.md) and [`vercel.json`](vercel.json) for Supabase schema setup (`supabase/schema.sql`), Google OAuth redirect URIs, Git-linked Vercel deployment (`https://mocking-bird-ivory.vercel.app`), and Google Apps Script configuration for `harshit0616t@gmail.com`.
