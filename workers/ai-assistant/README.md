# Sportmitr AI editorial assistant

This Worker adds an authenticated AI helper for Sportmitr editors. It does **not** scrape websites, fetch sports scores, or write to production sports tables.

## Routes

- `GET /health`
- `POST /editorial-assist` with a Supabase bearer token and JSON:
  - `{"task":"summarize","text":"...licensed or permitted source text..."}`
  - `{"task":"translate_hi","text":"..."}`
  - `{"task":"headline","text":"..."}`

Only users whose server-controlled `app_metadata.role` is `admin`, `editor`, or `sports_data_admin` can call it. User-editable metadata is not used for authorization. Inputs are limited to 12,000 characters. The model is instructed not to invent facts. AI output is a draft and must be checked before publication.

## Deployment status

The AI Worker has been deployed to `https://sportmitr-ai-assistant.sportmitr-edge.workers.dev`. The production and preview Pages environments are configured with `VITE_AI_WORKER_URL` pointing to this Worker. The `/health` endpoint and editor-only `/editorial-assist` route are published; authenticated end-to-end AI inference still needs a real editor-role session test.

## Deploy

From this directory, use Wrangler after connecting the Cloudflare account:

```sh
npx wrangler deploy
```

The AI binding is declared in `wrangler.jsonc`. Set the Supabase publishable key as a Worker secret (never commit it):

```sh
npx wrangler secret put SUPABASE_PUBLISHABLE_KEY
```

Add the final production domain to `APP_ORIGINS` before production use. Review Workers AI usage/pricing in the Cloudflare dashboard before enabling repeated calls.

## Live sports data is a separate integration

AI cannot create reliable live scores. Automatic ingestion needs a chosen data provider, a provider API key, permitted coverage for each sport/competition, a secure server-side Supabase write credential, source attribution, rate-limit-aware polling, idempotent upserts, stale-feed detection and review rules. No universal free feed legally covers every sport and website. Do not scrape sites that prohibit it or republish their protected content. The current Supabase sports tables are empty except the sports registry, so the home dashboard correctly shows empty states until a verified feed is connected.
