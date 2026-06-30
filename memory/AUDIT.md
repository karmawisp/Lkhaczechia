# AutoProfit AI — PHASE 1: FULL PRODUCT AUDIT
_Generated 2026-06-30. Audit of the actual implemented codebase (React CRA + FastAPI + MongoDB)._

## 0. Current Surface Area
**Pages (14):** Landing, Auth, Dashboard, Calculator, Auctions, Inspector (AI OCR), Documents (Doc AI), Vehicles, CRM, Assistant, Studio (Intelligence/Price/Ad), Notifications, Billing, Admin. **Global:** AI Copilot.
**APIs (~35 routes, single `server.py`):** auth (register/login/logout/me), calc, scenarios CRUD, opportunities+watchlist, vehicles CRUD, dashboard, notifications, ai/assistant(+history), ai/intelligence, ai/price-predict, ai/ad, ai/inspect, ai/document(+list/delete), customers CRUD, billing (packages/checkout/status/webhook), admin (stats/users/opportunities CRUD).
**AI:** Gemini `gemini-3-flash-preview` via Emergent key (text + vision). **Payments:** Stripe TEST one-time. **Auth:** JWT Bearer (localStorage).

---

## 1. SECURITY (highest concern)
| # | Severity | Finding | Location |
|---|----------|---------|----------|
| S1 | **P0** | **AI usage NOT metered/enforced.** Free plan advertises "10 AI/сар" but any user can call unlimited AI → direct cost/credit drain & business-model leak. | all `/api/ai/*` |
| S2 | **P0** | **No brute-force protection / rate limiting** on `/auth/login` (playbook recommended `login_attempts`; not implemented). | `auth/login` |
| S3 | **P0** | **No server-side file MIME validation** on uploads (only 8MB size check). Non-image bytes are base64'd & sent to AI; potential abuse/cost. | `ai/inspect`, `ai/document` |
| S4 | P1 | **No password reset / forgot-password** flow (playbook had it). Users locked out permanently. | auth |
| S5 | P1 | JWT lives 7 days, **no refresh rotation/revocation**; token in `localStorage` (XSS-exfiltratable). httpOnly cookie is set but unused by frontend. | `auth.jsx`, `create_token` |
| S6 | P1 | No **audit logs** for admin actions / payments / deletes. | global |
| S7 | P2 | CORS `allow_origins=["*"]` (acceptable for Bearer, but should be locked to known origin in prod). | middleware |
| S8 | P2 | No MFA, no bot protection, no GDPR data-export/delete endpoints. | global |
| S9 | P2 | AI **prompt-injection** possible via uploaded doc/sheet text steering the model. | vision endpoints |

## 2. DATA MODEL & SCALABILITY
| # | Sev | Finding |
|---|-----|---------|
| D1 | **P0** | **Money stored as float** (MNT/JPY). Float rounding corrupts financial totals — must be integer-cents/Decimal. |
| D2 | P1 | **Missing indexes** — only `users.email`. `vehicles/customers/documents/scenarios/watchlist/opportunities` queried by `user_id` with no index → slow at scale. |
| D3 | P1 | **No multi-tenant / organization model.** Vision needs orgs, teams, roles, dealer/broker/fleet accounts — current model is single-user only. |
| D4 | P1 | Mixed ID strategy: users `ObjectId`, app docs `uuid` string. Works but inconsistent; no FK integrity. |
| D5 | P2 | No pagination — list endpoints hard-cap `to_list(100..500)`. |
| D6 | P2 | No historical/event tables (price history, auction history, activity feed) → blocks "Data Platform" vision & analytics. |

## 3. AI OPPORTUNITIES / GAPS
- **Not streaming**: Assistant & Copilot block until full reply (slower UX). SSE recommended (playbook).
- **No caching/memoization** of intelligence/price-predict → repeat cost.
- **Cold-start 502**: first AI call via ingress can time out (observed). Needs warmup/async job pattern.
- Missing (vision): damage detection on photos, VIN decoder, negotiation assistant, recommendation engine, fraud/anomaly detection, market-trend forecast, ownership-cost prediction. Copilot is **not tool-using** (can't actually run the calculator, fetch a vehicle, or navigate).

## 4. WORKFLOWS / AUTOMATION (currently ZERO server-side automation)
- FX rates fetched **client-side on button press only** (`open.er-api.com`); no scheduled server sync.
- No background jobs: no auction sync, no daily reports, no watchlist price monitoring, no email/Telegram alerts, no auto-invoice/PDF.
- No webhook outbound system for integrators.

## 5. UX ISSUES
- **Destructive deletes have no confirm dialog** (vehicles, customers, scenarios, docs, opportunities) → accidental data loss.
- **Calculator lost input validation** (original had soft/hard range warnings; current version silently accepts bad numbers / `NaN`).
- Dashboard charts use **fake random 30-day data** (`P30`) — not real portfolio data. Misleading.
- Loading states are plain text ("Уншиж байна…"); **no skeletons**.
- No global error boundary; an AI parse failure shows a small note but no retry.

## 6. MOBILE / RESPONSIVE
- Sidebar→drawer works. **Wide tables (Auctions, Admin) overflow** on mobile with no horizontal scroll wrapper.
- Copilot panel width is capped (ok) but covers FAB targets on small screens.
- Inputs are usable; no mobile-specific camera capture for Inspector/Documents (vision wants `capture="environment"`).

## 7. PWA
- **Not a PWA**: no `manifest.json`, no service worker, no offline, not installable, no push. (Original Lovable app had a manifest.) Blocks "mobile app" + push-notification vision.

## 8. SEO
- CRA SPA, **no SSR/prerender**. Single static `<title>`; **no per-route meta/OG/Twitter tags, no sitemap.xml, no robots, no structured data**. Landing page is poorly crawlable → weak organic growth.

## 9. PERFORMANCE
- **No route-level code splitting / lazy loading** → one large JS bundle.
- No image optimization, no list virtualization, no HTTP caching headers.
- React Query used well (caching) but AI calls aren't cancellable.

## 10. ACCESSIBILITY
- Icon-only buttons (close, delete, send) **lack `aria-label`**.
- Modals lack **focus trap / Escape-to-close / focus return**.
- Native `<select>` used (ok) but custom toggles aren't keyboard-announced.
- Contrast generally good (amber on carbon); verify amber text on amber-tint backgrounds.

## 11. DESIGN CONSISTENCY
- Two parallel token sources (Tailwind hex in `tailwind.config.js` + CSS vars in `index.css`) — consistent today but easy to drift.
- Recharts emits `width(-1)/height(-1)` console warning on mount (cosmetic).
- Some `data-testid` naming drift (`vf-cost` vs documented `vf-cost_mnt`).

## 12. BUSINESS / MONETIZATION GAPS
- Billing is **one-time Stripe payment simulating a plan** — no real recurring subscriptions, no invoices, no usage credits, no proration, no trial.
- No referral/affiliate, no marketplace commissions, no API monetization, no white-label.
- **i18n regressed to MN-only** (original had MN/EN/JA) → blocks multi-country expansion.

---

## PRIORITY MATRIX (do next, in order)
**P0 — must fix (correctness, cost, money):**
1. Enforce **AI usage quotas per plan** (meter + block) — S1.
2. Store **money as integers** + a money utility — D1.
3. **Login rate-limiting / lockout** + **password reset** — S2, S4.
4. **Server-side file MIME validation** — S3.
5. Add **MongoDB indexes** on `user_id`/`created_at` — D2.

**P1 — platform foundations:**
6. **Organizations/teams + RBAC** (multi-tenant) — D3.
7. **Real dashboard data** + activity/price-history tables — U/D6.
8. **Streaming AI** (SSE) for Assistant/Copilot + cold-start warmup — AI.
9. **Confirm dialogs** on deletes + restore Calculator validation — UX.
10. **PWA** (manifest + SW + installable + push) and **SEO** (react-helmet meta, sitemap, prerender) — PWA/SEO.
11. **Recurring Stripe subscriptions** + invoices + credits — Business.

**P2 — growth & polish:**
12. Code-splitting/lazy routes, table mobile-scroll, skeletons, a11y labels/focus traps.
13. Multi-language (EN/JA) + multi-country tax engine.
14. Copilot **tool-use** (run calc, open pages, fetch data), recommendation engine, VIN decoder.
15. Automations (FX cron, watchlist monitor, daily email/Telegram), audit logs.

---

## NOTES ON CURRENT MOCKED / NON-REAL DATA
- Opportunities, notifications, CRM customers, dashboard 30-day chart, FX ticker = **seeded/mock**, not live.
- Stripe = **TEST mode**, one-time payment upgrades the plan (not a true recurring subscription).
- AI plan limits are **advertised but not enforced**.
