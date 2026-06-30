# AutoProfit AI — PRD

## Original Problem Statement
User uploaded a Lovable/Supabase export of "AutoProfit AI" (Japan→Mongolia car-import profit & auction-intelligence SaaS, Mongolian language) and asked: "Үүнийг бүрэн AI Saas app болгоё" — rebuild it as a complete, deployable AI SaaS on this platform.

## Architecture
- Frontend: React (CRA + craco), react-router-dom, @tanstack/react-query, recharts, sonner, Tailwind (custom "Bloomberg trader terminal" dark theme: carbon black + amber #F0B90B, IBM Plex Sans / JetBrains Mono).
- Backend: FastAPI (single server.py), MongoDB (motor). All routes under /api.
- Auth: JWT (bcrypt), Bearer token stored in localStorage `ap_token`. Admin + demo users seeded.
- AI: emergentintegrations LlmChat, Gemini `gemini-3-flash-preview`, via EMERGENT_LLM_KEY.
- Payments: Stripe (emergentintegrations) test mode (sk_test_emergent), fixed server-side packages, checkout + status polling + webhook.

## User Personas
- Car importers/dealers (Japan→Mongolia), individual importers, import companies (enterprise).

## Core Requirements (static)
- Real-time import profit/margin/ROI calculator (excise per cc by age, customs, VAT, freight).
- Auction opportunity intelligence + watchlist.
- AI assistant, AI vehicle intelligence, AI price prediction, AI ad generator.
- Vehicle portfolio management, dashboard analytics, notifications.
- Subscription billing (Free/Pro/Enterprise), admin console.

## Implemented (2026-06-30)
- JWT auth (register/login/me/logout), seeded admin (admin@autoprofit.ai/admin123) + demo (demo@autoprofit.ai/demo123).
- Landing page (trader-terminal hero, live ticker, interactive mini-calculator, modules, pricing table).
- Dashboard (KPIs, 30-day profit area chart, status bar chart, recent vehicles).
- Profit Calculator (live calc, presets, FX rates fetch, save/load/delete scenarios, cost pie).
- Auctions (8 seeded opportunities, all/hot/watch tabs, watchlist toggle).
- Vehicles CRUD (add/edit/delete modal, status, profit).
- AI Assistant (persistent chat, Gemini, Mongolian).
- AI Studio (Intelligence, Price prediction, Ad writer — Gemini JSON outputs).
- Billing (3 plans, Stripe checkout + status polling, plan upgrade on payment).
- Notifications (seeded, mark-all-read), Admin console (stats + users, RBAC, opportunity add/delete management).
- AI Inspector (/inspector): upload auction-sheet/car image → Gemini vision OCR → structured JSON (make/model/year/engine/mileage/grade/equipment/damage/estimate) → one-click prefill into Calculator.
- Admin opportunity management: add/delete auction opportunities (replaces pure seed data).
- Non-admin users redirected away from /admin (AdminShell guard).
- E2E tested: iter1 22/22 backend + 100% frontend; iter2 new features (Inspector OCR + Admin opps) 100% frontend. No critical issues.

## Backlog / Next
- P1: Real auction data source integration (currently seeded), email notifications (Resend), PDF profit report export.
- P1: Auction sheet OCR (image upload + AI parse) — original app had this; needs object storage.
- P2: Multi-language (EN/JA) full i18n (currently MN-first), team seats for Enterprise, Stripe recurring subscriptions (currently one-time checkout simulating plan upgrade).
- P2: Split server.py into routers; silence recharts mount warning (min-height).

## Next Action Items
- Integrate a live auction feed or CSV import for real opportunities.
- Add auction-sheet OCR (AI vision) with object storage upload.
