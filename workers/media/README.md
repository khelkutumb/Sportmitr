# Sportmitr media Worker

This Worker keeps the R2 bucket private. It serves only the `public/` object prefix and creates short-lived, content-type and content-length bound S3-compatible PUT URLs for authenticated admin/editor users.

## Bindings and secrets

The Wrangler configuration binds the existing `sportmitr-media` bucket. Before enabling `/upload-url`, configure:

- `SUPABASE_PUBLISHABLE_KEY` as a Worker variable (public key only).
- `R2_ACCESS_KEY_ID` as a Worker secret.
- `R2_SECRET_ACCESS_KEY` as a Worker secret (the R2 S3 Secret Access Key, not the Cloudflare API token value).

Use a bucket-scoped R2 Object Read & Write token limited to `sportmitr-media`. Do not use an account-wide R2 Admin token. Never put credentials in Git, browser environment variables, or source code.

Example Wrangler secret setup:

```bash
npx wrangler secret put SUPABASE_PUBLISHABLE_KEY
npx wrangler secret put R2_ACCESS_KEY_ID
npx wrangler secret put R2_SECRET_ACCESS_KEY
```

Deploy from this directory with `npx wrangler deploy`.

## Upload flow

1. Authenticated editor/admin calls `POST /upload-url` with a Supabase access token, `contentType`, `size`, and one of `articles | athletes | teams | competitions`.
2. Worker validates the access token with Supabase Auth and checks trusted `app_metadata.role`.
3. Worker returns a five-minute presigned PUT URL scoped to a random key under `public/<category>/`.
4. Browser uploads the image directly to R2 with the exact signed `Content-Type` and `Content-Length` headers.
5. Public reads go through `GET /media/public/<object-key>`; the R2 bucket itself remains private.

Accepted image types: JPEG, PNG, WebP and AVIF. Maximum advertised size: 8 MiB. SVG is deliberately not accepted.
