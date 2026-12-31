import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateSync } from "node:zlib";

import { sayfaSayisi } from "../lib/pdf.js";

const sayfalar = (n) => Array.from({ length: n }, (_, i) => `${i + 4} 0 obj\n<< /Type /Page /Parent 2 0 R >>\nendobj\n`).join("");
const pdf = (...parcalar) => Buffer.concat(["%PDF-1.7\n2 0 obj\n<< /Type /Pages /Count 3 >>\nendobj\n", ...parcalar, "%%EOF"].map((p) => Buffer.from(p)));
const paket = (icerik) => { const v = deflateSync(icerik); return Buffer.concat([Buffer.from(`9 0 obj\n<< /Type /ObjStm /N 3 /First 20 /Filter /FlateDecode /Length ${v.length} >>\nstream\r\n`), v, Buffer.from("\nendstream\nendobj\n")]); };

test("PDF'in sayfaları sayılır; sıkıştırılmış kayıtlar da açılır", () => {
  assert.equal(sayfaSayisi(pdf(sayfalar(3))), 3);
  assert.equal(sayfaSayisi(pdf(paket(sayfalar(2)), paket(sayfalar(12)))), 14);
});

test("bozuk ya da patlayan paket sunucuyu düşürmez", () => {
  assert.equal(sayfaSayisi(pdf("9 0 obj << /Type /ObjStm >>\nstream\nbozuk\nendstream", sayfalar(1))), 1);
  assert.equal(sayfaSayisi(pdf(paket("/Type /Page ".repeat(3_000_000)))), 0);
});
