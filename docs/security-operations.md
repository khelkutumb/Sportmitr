# Sportmitr operational security

## Administrator roles

The application reads permissions only from the Supabase Auth user's trusted `app_metadata.role` claim. It never uses editable `user_metadata` for authorization.

Supported role values:

- `admin`: full sports-data and editorial administration.
- `sports_data_admin`: source, sports data, verification and moderation.
- `editor`: editorial drafts, review and publishing.

Assign these roles only to trusted accounts from the Supabase Auth administration interface or a trusted server-side administrative process. Do not expose a service-role key in the browser or commit it to Git. A user cannot grant themselves an admin role from the Sportmitr UI.

## Source permissions

A data source must be registered with a clear type, public URL, licence/terms URL and short licence summary where available. `can_display_publicly` must remain false unless the source's actual terms permit the intended public display and attribution.

Public database policies enforce that setting for matches, records, rankings, athletes, teams, competitions and source-linked citations. Verification alone does not override source restrictions.

## R2 media uploads

The `sportmitr-media` R2 bucket must remain private. The Worker:

- Validates Supabase access tokens and trusted admin/editor roles.
- Issues short-lived upload URLs for JPEG, PNG, WebP and AVIF images up to 8 MiB.
- Stages uploads and verifies the actual uploaded object's size and content type before copying to the public media prefix.
- Serves only objects marked verified.

Configure `SUPABASE_PUBLISHABLE_KEY`, `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` as Worker secrets/variables in Cloudflare. Use R2 Object Read & Write credentials scoped only to `sportmitr-media`. These credential values must never enter Git or frontend `VITE_*` variables. Do not paste secrets into chat.

## Deployment

Cloudflare Pages deployment and a canonical custom domain are not yet configured. Add the production origin to the Worker `APP_ORIGINS` variable and the R2 bucket CORS policy before enabling browser uploads from that origin.

The current Vite frontend is client-rendered. Add prerendering or server-side rendering and validate metadata, canonical URLs, sitemap, robots, hreflang and structured data before production SEO sign-off.

## Regional considerations

The retained Supabase project is in Sydney. It is operational and is kept by product decision, but Indian users may experience higher database latency than with an India-region project. Measure actual performance before considering any migration; do not recreate or move the production project without an approved migration plan.
