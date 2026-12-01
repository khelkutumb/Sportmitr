# Sportmitr media Worker

This Worker keeps the R2 bucket private. It serves verified objects from the `public/` prefix and creates short-lived, content-type-bound S3-compatible PUT URLs for authenticated admin/editor users.

## Bindings and secrets

The Wrangler configuration binds the existing `sportmitr-media` bucket. Before enabling uploads, configure these Worker secrets (never commit them):

- `SUPABASE_PUBLISHABLE_KEY` — the Supabase publishable key used to validate user sessions.
- `R2_ACCESS_KEY_ID` — Access Key ID for an R2 Object Read & Write token scoped only to `sportmitr-media`.
- `R2_SECRET_ACCESS_KEY` — matching R2 S3 Secret Access Key.

Do not use an account-wide R2 Admin token. Never put credentials in Git, browser environment variables, or source code.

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
3. Worker returns a five-minute presigned PUT URL scoped to a random key under `staging/<user-id>/`.
4. Browser uploads the image directly to R2 using the exact signed `Content-Type` header.
5. Client calls `POST /verify-upload`. Worker checks the actual object size and type, deletes invalid uploads, then copies a valid object into `public/<category>/` and marks it verified.
6. Public reads go through `GET /media/public/<object-key>`; unverified staging objects are never served.

Accepted image types: JPEG, PNG, WebP and AVIF. Maximum verified size: 8 MiB. SVG is deliberately not accepted.
