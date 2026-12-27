import assert from "node:assert/strict";
import { test } from "node:test";

import { paylasimSec } from "../lib/paylasim.ts";

test("paylaşılanlardan ilk fotoğraf ya da PDF alınır", () => {
  const yazi = { value: "Fişin ekte", contentUri: null, contentMimeType: null };
  const pdf = { value: "content://posta/1", contentUri: "file:///c/fis.pdf", contentMimeType: "application/pdf", originalName: "fis.pdf" };
  assert.deepEqual(paylasimSec([yazi, pdf]), { pdf: true, uri: "file:///c/fis.pdf", ad: "fis.pdf", kaynak: "content://posta/1" });
  assert.deepEqual(paylasimSec([{ contentUri: "file:///c/a", contentMimeType: "image/*" }]), { pdf: false, uri: "file:///c/a", ad: "Fotoğraf", kaynak: "file:///c/a" });
  assert.equal(paylasimSec([]), null);
  assert.equal(paylasimSec([yazi, { contentUri: "file:///c/a.mp4", contentMimeType: "video/mp4" }]), null);
  assert.equal(paylasimSec([{ contentUri: "https://x.com/a.jpg", contentMimeType: "image/jpeg" }]), null);
});
