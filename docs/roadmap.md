# Sportmitr product delivery

Status reflects the repository and connected services inspected on 2 December 2026. A UI route existing does not mean the underlying service is complete.

## Live foundation
- [x] React + TypeScript application with responsive desktop/mobile shell.
- [x] English and Hindi language foundation.
- [x] Supabase Auth magic-link sign-in, profile preferences and saved favourites.
- [x] Sports, teams, athletes, competitions, matches, records, rankings and editorial schema with RLS.
- [x] Admin data tools, review queue and audit-trail foundation.
- [x] Cloudflare Pages production deployment.
- [x] Cloudflare R2 media Worker with signed uploads and content-signature validation for staff-managed media.
- [x] Motion route/navigation feedback with reduced-motion support.
- [x] Honest data empty states and visible source attribution in match/home views.

## In this product-completion change
- [x] Add email/password sign-up, sign-in, password reset and password update flows.
- [x] Add persistent contact, problem-report and feedback submissions with a role-restricted admin inbox.
- [x] Introduce a legible sports-editorial visual system across desktop and mobile.
- [x] Add a direct account entry in the top navigation.
- [x] Add the support inbox schema as a source-controlled additive migration and apply it to the connected Supabase project with RLS.
- [x] Add owner-scoped profile photo uploads through Cloudflare R2; the updated Worker must be deployed before the avatar control works on production.

## Still required before calling the platform complete
- [x] Deploy the avatar-capable media Worker as a version inheriting the known-good R2 bucket and Supabase bindings; production origin CORS is configured.
- [ ] Complete a signed-in browser upload test from the production account page and verify the resulting public R2 URL.
- [ ] Account deletion and privacy-request execution through a trusted server-side workflow; never expose a service-role key in the browser.
- [ ] Actual email/push notification delivery, provider configuration, opt-in/out and delivery logs. Current notification settings are preferences only.
- [ ] Configure and test Supabase email templates, SMTP delivery, redirect allow-list and abuse protection for login, signup and password recovery.
- [ ] Add server-side rate limiting/anti-spam protection to public support submissions.
- [ ] Build a scheduled, source-specific ingestion pipeline using only sources whose terms allow the intended public/commercial display. Do not scrape or use paid tiers/trials.
- [ ] Reconcile staged 2026 data before publication; imported rows remain pending and are not a live feed.
- [ ] Add sport-specific scorecards, tables, brackets, player/team stats and match events only when a permitted source supplies verified fields.
- [ ] Add editorial media workflows and content corrections/rights handling.
- [ ] Add SEO prerender/SSR, canonical metadata, sitemap generation and structured data for dynamic entity/article pages.
- [ ] Add end-to-end browser, accessibility, responsive and performance tests, plus production CSP validation.
- [ ] Replace preliminary Privacy, Terms, Cookies, Copyright and Disclaimer wording with reviewed notices using the operator's actual legal identity and contact details.

## Data publication rules
- Never publish pending records or treat source-local dates as UTC kickoff times without an explicit timezone.
- Missing scores, statistics, rankings and images remain unavailable; no generated or guessed replacement values.
- Keep player images at permitted external URLs; do not copy third-party athlete images to R2.
- Use only free sources with public/commercial redistribution rights; respect attribution, licence terms, caching and rate limits.

## Operational checks
Run npm run typecheck, npm run lint, npm test and npm run build before merging. Apply migrations only after review and record their applied version.
