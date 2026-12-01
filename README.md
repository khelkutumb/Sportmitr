# Sportmitr

Sportmitr is an India-first, multilingual sports discovery and information platform.

## Product principles
- Verified information only: fixtures, results, statistics and records are never fabricated.
- Sport-neutral core model: team and individual sports coexist without forcing one sport's data format onto another.
- Source provenance: production facts carry a source and update timestamp.
- Secure by default: public users cannot edit official sports data; privileged credentials stay server-side.
- English and Hindi are first-class product languages.

## Current phase
The Phase 1 foundation includes React, TypeScript, Vite, Tailwind CSS, routed page shells, responsive navigation, English/Hindi switching, and a configurable sports registry. Database, authentication, licensed data feeds, R2 upload signing and production deployment are staged behind reviewed configuration. No real match data is bundled.

## Getting started
```bash
npm install
npm run dev
```

Create a local .env from .env.example only when connecting the backend.

## Quality checks
```bash
npm run typecheck
npm run lint
npm run build
```

See docs/architecture.md and docs/roadmap.md.
