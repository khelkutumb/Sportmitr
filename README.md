# Sportmitr

Sportmitr is an India-first, multilingual sports discovery and information platform.

## Product principles

- Verified information only: fixtures, results, statistics and records are never fabricated.
- Sport-neutral core model: team and individual sports can coexist without forcing one sport's data format onto another.
- Source provenance: production facts must carry a source and an update timestamp.
- Secure by default: public users cannot edit official sports data; privileged credentials stay server-side.
- English and Hindi are first-class product languages.

## Current phase

This repository contains the Phase 1 application foundation: React, TypeScript, Vite, Tailwind CSS, routed page shells, accessible responsive navigation, English/Hindi language switching, and a configurable sports registry.

Backend schema, authentication, licensed data integrations, R2 upload signing, and production deployment are intentionally staged behind reviewed migrations and server-side configuration. No real match data is bundled.

## Getting started

```bash
npm install
npm run dev
```

Create a local `.env` from `.env.example` only when connecting the backend.

## Quality checks

```bash
npm run typecheck
npm run lint
npm run build
```

## Architecture

- Frontend: React + TypeScript + Vite
- Styling: Tailwind CSS
- Routing: React Router
- Internationalisation: i18next (English and Hindi)
- Backend target: existing Supabase project
- Media target: existing Cloudflare R2 bucket `sportmitr-media`
- Deployment target: Cloudflare Pages, pending domain and deployment configuration

See `docs/architecture.md` and `docs/roadmap.md`.
