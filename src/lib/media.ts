import { supabase } from "./supabase";

export type MediaCategory = "articles" | "athletes" | "teams" | "competitions" | "avatars";

type UploadUrlResponse = {
  uploadUrl: string;
  objectKey: string;
  category: MediaCategory;
  expectedSize: number;
  expiresIn: number;
  headers: { "Content-Type": string };
};

type VerifyResponse = {
  verified: boolean;
  objectKey: string;
};

const workerBaseUrl = import.meta.env.VITE_MEDIA_WORKER_URL?.replace(/\/$/, "");
const maxImageBytes = 8 * 1024 * 1024;
const supportedImageTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

async function readJson<T>(response: Response): Promise<T> {
  const body = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(body.error || `Media request failed with status ${response.status}`);
  }
  return body;
}

/**
 * Upload Sportmitr-owned media directly from the browser to R2 with a short-lived
 * presigned URL, then ask the Worker to verify it. Personal avatars are scoped to
 * the signed-in user. Externally sourced athlete/player images stay at their
 * permitted source URLs and must never be copied into R2.
 */
export async function uploadSportmitrImage(
  file: File,
  category: MediaCategory,
): Promise<{ objectKey: string; url: string }> {
  if (!supabase) throw new Error("Sportmitr backend is not configured.");
  if (!workerBaseUrl) throw new Error("Sportmitr media service is not configured.");
  if (!supportedImageTypes.has(file.type)) {
    throw new Error("Choose a JPEG, PNG, WebP or AVIF image.");
  }
  if (file.size < 1 || file.size > maxImageBytes) {
    throw new Error("Image must be 8 MiB or smaller.");
  }

  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error("Could not read the current sign-in session.");
  const accessToken = data.session?.access_token;
  if (!accessToken) throw new Error("Sign in with an authorized Sportmitr editor account first.");

  const authHeaders = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };

  const signedResponse = await fetch(workerBaseUrl + "/upload-url", {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({ contentType: file.type, size: file.size, category }),
  });
  const signed = await readJson<UploadUrlResponse>(signedResponse);

  const uploadResponse = await fetch(signed.uploadUrl, {
    method: "PUT",
    headers: signed.headers,
    body: file,
  });
  if (!uploadResponse.ok) {
    throw new Error(`R2 upload failed with status ${uploadResponse.status}.`);
  }

  const verifyResponse = await fetch(workerBaseUrl + "/verify-upload", {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      objectKey: signed.objectKey,
      category,
      expectedSize: file.size,
    }),
  });
  const verified = await readJson<VerifyResponse>(verifyResponse);
  if (!verified.verified) throw new Error("The uploaded image did not pass verification.");

  return {
    objectKey: verified.objectKey,
    url: getSportmitrMediaUrl(verified.objectKey),
  };
}

export function getSportmitrMediaUrl(objectKey: string): string {
  if (!workerBaseUrl) throw new Error("Sportmitr media service is not configured.");
  const safeKey = objectKey.split("/").map(encodeURIComponent).join("/");
  return workerBaseUrl + "/media/public/" + safeKey.replace(/^public\//, "");
}
