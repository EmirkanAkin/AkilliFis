import assert from "node:assert/strict";
import { test } from "node:test";

import { paylasimSec, TOPLU_EN_COK } from "../../lib/fis/paylasim.ts";

test("paylaşılanlardan yalnız fotoğraf ve PDF alınır", () => {
  const yazi = { value: "Fişin ekte", contentUri: null, contentMimeType: null };
  const pdf = { value: "content://posta/1", contentUri: "file:///c/fis.pdf", contentMimeType: "application/pdf", originalName: "fis.pdf" };
  const foto = { contentUri: "file:///c/a", contentMimeType: "image/*" };
  assert.deepEqual(paylasimSec([yazi, pdf, foto]), [{ uri: "file:///c/fis.pdf", pdf: "fis.pdf", kaynak: "content://posta/1" }, { uri: "file:///c/a", kaynak: "file:///c/a" }]);
  assert.deepEqual(paylasimSec([yazi, { contentUri: "file:///c/a.mp4", contentMimeType: "video/mp4" }, { contentUri: "https://x.com/a.jpg", contentMimeType: "image/jpeg" }]), []);
  assert.equal(paylasimSec(Array(TOPLU_EN_COK + 5).fill(foto)).length, TOPLU_EN_COK);
});
