# Sportmitr

Sportmitr is an India-first, English/Hindi sports discovery and information platform for following sports, teams, athletes, competitions, fixtures, results and stories.

## Product principles
- **Verified facts only:** do not invent fixtures, results, rankings, statistics or match events.
- **Source provenance:** public sports facts must have a source that permits the intended public display, plus attribution and freshness information.
- **Sport-neutral:** team and individual sports coexist without forcing one sport's scoring or roster model onto another.
- **India-first and multilingual:** responsive, mobile-first UX with English and Hindi support.
- **Secure by default:** Supabase publishable key only in the browser; privileged roles are trusted app metadata claims; private data uses RLS.
- **Media rights:** use externally hosted athlete images only when permitted, and never copy third-party player images into R2.

## Stack
- React 19, TypeScript, Vite, React Router and Motion.
- Supabase Auth + PostgreSQL with Row Level Security.
- Cloudflare Pages for the frontend; Cloudflare Workers + R2 for media handling.

## Local development
~~~bash
npm install
npm run dev
~~~

Configure local values using the .env.example file. Never put a Supabase service-role key, R2 secret, or Cloudflare API token in a VITE_* variable or Git.

## Quality gates
~~~bash
npm run typecheck
npm run lint
npm test
npm run build
~~~

Read docs/design-system.md, docs/architecture.md, docs/security-operations.md and docs/roadmap.md.

## Release caution
The existence of a route is not proof that its delivery channel, data source, legal process or account lifecycle is operational. Check the roadmap before describing the platform as complete.
