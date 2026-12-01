# Sportmitr architecture

## Current frontend
- React + TypeScript + Vite, with a responsive application shell.
- React Router provides direct client routes for planned product areas.
- Tailwind CSS is installed through the Vite plugin; the initial UI uses a tokenised CSS layer.
- i18next provides English and Hindi dictionaries. Language selection is persisted locally.
- A configurable sports registry is the presentation-layer starting point for a sport-neutral catalogue.

## Connected services
- Supabase: existing project retained. The frontend must use only its publishable/anon key. Database migrations are source-controlled before they are applied.
- Cloudflare R2: existing sportmitr-media bucket retained. Upload authorization must happen in a Worker or trusted server function that issues short-lived presigned URLs. R2 secret keys must never be sent to the browser.
- Hosting: Cloudflare Pages project `sportmitr` is connected, with production at `https://sportmitr.pages.dev`; branch previews are used for review.

## Data integrity
Production match, ranking, record and athlete data must carry provenance (source and retrieval/update time). Only verified/published information is shown publicly. Missing data is represented as unavailable, not estimated or fabricated. Initial 2026 football and Formula One snapshots from CC0 / CC BY 4.0 datasets have been staged in Supabase for 21 football competitions, the FIFA World Cup and Formula One; imported entities remain pending and matches remain private until review. See docs/2026-sports-data-import.md for counts, freshness limitations and licence notes.

## SEO limitation
The current Vite shell is client-rendered. Production SEO requirements call for prerendering or server rendering of indexable sport, athlete, team, tournament and article pages, plus canonical URLs, sitemap, hreflang, structured data and metadata. This must be implemented before launch; the current client-only build is not SEO-complete.
