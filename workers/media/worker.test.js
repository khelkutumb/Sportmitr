import assert from "node:assert/strict";
import test from "node:test";
import { canUploadCategory, matchesImageSignature } from "./worker.js";

test("accepts matching JPEG bytes", () => {
  assert.equal(matchesImageSignature(Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]), "image/jpeg"), true);
});

test("accepts matching PNG bytes", () => {
  assert.equal(matchesImageSignature(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "image/png"), true);
});

test("accepts matching WebP bytes", () => {
  assert.equal(matchesImageSignature(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), "image/webp"), true);
});

test("accepts matching AVIF bytes", () => {
  assert.equal(matchesImageSignature(Uint8Array.from([0, 0, 0, 12, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66]), "image/avif"), true);
});

test("rejects mismatched, truncated and unsupported image content", () => {
  assert.equal(matchesImageSignature(Uint8Array.from([0xff, 0xd8, 0xff]), "image/png"), false);
  assert.equal(matchesImageSignature(Uint8Array.from([0xff, 0xd8]), "image/jpeg"), false);
  assert.equal(matchesImageSignature(new Uint8Array(), "image/gif"), false);
});

test("allows authenticated users to upload only to the avatar category", () => {
  const user = { id: "user-123", app_metadata: {} };
  assert.equal(canUploadCategory(user, "avatars"), true);
  assert.equal(canUploadCategory(user, "articles"), false);
  assert.equal(canUploadCategory(user, "athletes"), false);
});

test("keeps editorial uploads restricted to trusted staff roles", () => {
  const editor = { id: "editor-123", app_metadata: { role: "editor" } };
  const admin = { id: "admin-123", app_metadata: { role: "admin" } };
  assert.equal(canUploadCategory(editor, "articles"), true);
  assert.equal(canUploadCategory(admin, "competitions"), true);
  assert.equal(canUploadCategory(editor, "avatars"), true);
  assert.equal(canUploadCategory({ id: "user-123" }, "unknown"), false);
  assert.equal(canUploadCategory(null, "avatars"), false);
});
