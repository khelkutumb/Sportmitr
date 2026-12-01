const encoder = new TextEncoder();

const allowedTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif"
};
const allowedCategories = new Set(["articles", "athletes", "teams", "competitions", "avatars"]);
const maxBytes = 8 * 1024 * 1024;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...headers }
  });
}

function cors(origin, env) {
  const allowed = (env.APP_ORIGINS || "").split(",").map((value) => value.trim()).filter(Boolean);
  if (!origin || !allowed.includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Authorization,Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

function hex(bytes) {
  return Array.from(new Uint8Array(bytes)).map((value) => value.toString(16).padStart(2, "0")).join("");
}

function awsEncode(value) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (character) =>
    "%" + character.charCodeAt(0).toString(16).toUpperCase()
  );
}

async function sha256(value) {
  return hex(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}

async function hmac(keyBytes, value) {
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}

async function presignPut(env, key, mime) {
  if (!env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY) {
    throw new Error("R2 signing credentials are not configured");
  }

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const scope = dateStamp + "/auto/s3/aws4_request";
  const host = env.R2_ACCOUNT_ID + ".r2.cloudflarestorage.com";
  const canonicalUri = "/" + env.R2_BUCKET + "/" + key.split("/").map(awsEncode).join("/");
  const parameters = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", env.R2_ACCESS_KEY_ID + "/" + scope],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", "300"],
    ["X-Amz-SignedHeaders", "content-type;host"]
  ];
  const canonicalQuery = parameters
    .slice()
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([name, value]) => awsEncode(name) + "=" + awsEncode(value))
    .join("&");

  const signedHeaders = "content-type;host";
  const canonicalHeaders = "content-type:" + mime + "\n" + "host:" + host + "\n";
  const canonicalRequest =
    "PUT\n" + canonicalUri + "\n" + canonicalQuery + "\n" +
    canonicalHeaders + "\n" + signedHeaders + "\nUNSIGNED-PAYLOAD";
  const stringToSign =
    "AWS4-HMAC-SHA256\n" + amzDate + "\n" + scope + "\n" +
    await sha256(canonicalRequest);

  let signingKey = await hmac(encoder.encode("AWS4" + env.R2_SECRET_ACCESS_KEY), dateStamp);
  signingKey = await hmac(signingKey, "auto");
  signingKey = await hmac(signingKey, "s3");
  signingKey = await hmac(signingKey, "aws4_request");
  const signature = hex(await hmac(signingKey, stringToSign));

  return "https://" + host + canonicalUri + "?" + canonicalQuery + "&X-Amz-Signature=" + signature;
}

async function validateUser(request, env) {
  const authorization = request.headers.get("authorization");
  if (!authorization || !authorization.toLowerCase().startsWith("bearer ")) return null;

  const response = await fetch(env.SUPABASE_URL + "/auth/v1/user", {
    headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, authorization }
  });
  if (!response.ok) return null;
  return await response.json();
}

function hasMediaRole(user) {
  return ["admin", "editor", "sports_data_admin"].includes(user?.app_metadata?.role);
}

export function canUploadCategory(user, category) {
  if (!user?.id || !allowedCategories.has(category)) return false;
  return category === "avatars" || hasMediaRole(user);
}

export function matchesImageSignature(bytes, mime) {
  const startsWith = (values) => values.every((value, index) => bytes[index] === value);
  const ascii = (start, length) => String.fromCharCode(...bytes.slice(start, start + length));
  if (mime === "image/jpeg") return startsWith([0xff, 0xd8, 0xff]);
  if (mime === "image/png") return startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (mime === "image/webp") return ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP";
  if (mime === "image/avif") return ascii(4, 4) === "ftyp" && ["avif", "avis"].includes(ascii(8, 4));
  return false;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const corsHeaders = cors(origin, env);

    if (request.method === "OPTIONS") {
      if (!corsHeaders["Access-Control-Allow-Origin"]) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "sportmitr-media" }, 200, corsHeaders);
    }

    if (url.pathname.startsWith("/media/public/") && request.method === "GET") {
      const key = url.pathname.slice("/media/".length);
      if (key.split("/").some((part) => part === ".." || part === "." || part === "")) {
        return json({ error: "Invalid object path" }, 400, corsHeaders);
      }

      const object = await env.R2_MEDIA.get(key);
      if (!object || object.customMetadata?.verified !== "true") {
        return json({ error: "Not found" }, 404, corsHeaders);
      }

      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set("etag", object.httpEtag);
      headers.set("cache-control", "public, max-age=31536000, immutable");
      headers.set("x-content-type-options", "nosniff");
      headers.set("content-security-policy", "default-src 'none'; sandbox");
      for (const [name, value] of Object.entries(corsHeaders)) headers.set(name, value);
      return new Response(object.body, { headers });
    }

    if (url.pathname === "/upload-url" && request.method === "POST") {
      if (!corsHeaders["Access-Control-Allow-Origin"]) return json({ error: "Origin not allowed" }, 403);
      const user = await validateUser(request, env);
      if (!user?.id) return json({ error: "Authentication required" }, 401, corsHeaders);

      let input;
      try { input = await request.json(); }
      catch { return json({ error: "Invalid JSON" }, 400, corsHeaders); }

      const contentType = String(input?.contentType || "").toLowerCase();
      const extension = Object.hasOwn(allowedTypes, contentType) ? allowedTypes[contentType] : undefined;
      const size = Number(input?.size);
      const category = String(input?.category || "");

      if (!extension) return json({ error: "Unsupported image type" }, 415, corsHeaders);
      if (!Number.isSafeInteger(size) || size < 1 || size > maxBytes) {
        return json({ error: "Image must be between 1 byte and 8 MiB" }, 413, corsHeaders);
      }
      if (!allowedCategories.has(category)) return json({ error: "Invalid media category" }, 400, corsHeaders);
      if (!canUploadCategory(user, category)) return json({ error: "Insufficient role" }, 403, corsHeaders);
      if (!env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY) {
        return json({ error: "R2 signing credentials are not configured" }, 503, corsHeaders);
      }

      const objectKey = "staging/" + user.id + "/" + crypto.randomUUID() + "." + extension;
      try {
        const uploadUrl = await presignPut(env, objectKey, contentType);
        return json({ uploadUrl, objectKey, category, expectedSize: size, expiresIn: 300,
          headers: { "Content-Type": contentType } }, 200, corsHeaders);
      } catch {
        return json({ error: "Could not sign upload URL" }, 503, corsHeaders);
      }
    }

    if (url.pathname === "/verify-upload" && request.method === "POST") {
      if (!corsHeaders["Access-Control-Allow-Origin"]) return json({ error: "Origin not allowed" }, 403);
      const user = await validateUser(request, env);
      if (!user?.id) return json({ error: "Authentication required" }, 401, corsHeaders);

      let input;
      try { input = await request.json(); }
      catch { return json({ error: "Invalid JSON" }, 400, corsHeaders); }

      const objectKey = String(input?.objectKey || "");
      const category = String(input?.category || "");
      const expectedSize = Number(input?.expectedSize);
      if (!canUploadCategory(user, category) || !Number.isSafeInteger(expectedSize) || expectedSize < 1 || expectedSize > maxBytes ||
          !objectKey.startsWith("staging/" + user.id + "/") ||
          objectKey.split("/").some((part) => part === ".." || part === "." || part === "")) {
        return json({ error: "Invalid upload reference" }, 400, corsHeaders);
      }

      const object = await env.R2_MEDIA.get(objectKey);
      if (!object) return json({ error: "Uploaded object not found" }, 404, corsHeaders);
      const mime = object.httpMetadata?.contentType || "";
      const extension = Object.hasOwn(allowedTypes, mime) ? allowedTypes[mime] : undefined;
      const bytes = new Uint8Array(await object.arrayBuffer());
      if (!extension || object.size !== expectedSize || object.size < 1 || object.size > maxBytes ||
          bytes.byteLength !== object.size || !matchesImageSignature(bytes, mime)) {
        await env.R2_MEDIA.delete(objectKey);
        return json({ error: "Uploaded image failed content and size verification and was removed" }, 415, corsHeaders);
      }

      const publicKey = category === "avatars"
        ? "public/avatars/" + user.id + "/" + crypto.randomUUID() + "." + extension
        : "public/" + category + "/" + crypto.randomUUID() + "." + extension;
      await env.R2_MEDIA.put(publicKey, bytes, {
        httpMetadata: {
          contentType: mime,
          cacheControl: "public, max-age=31536000, immutable"
        },
        customMetadata: { verified: "true", uploadedBy: user.id }
      });
      await env.R2_MEDIA.delete(objectKey);
      return json({ verified: true, objectKey: publicKey }, 200, corsHeaders);
    }

    return json({ error: "Not found" }, 404, corsHeaders);
  }
};
