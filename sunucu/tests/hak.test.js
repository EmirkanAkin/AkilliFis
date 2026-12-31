// Sayaç yazımının kimin yetkisiyle yapıldığı. Sayıların kendisi emülatörde denenir (tests/emulator/hak.test.mjs).
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { test } from "node:test";

process.env.FIREBASE_PROJECT_ID = "demo";
const { hakKullan } = await import("../lib/hak.js");
const kisi = { uid: "ali", adres: "1.2.3.4" };

function taklit(t, { jetonDurumu = 200 } = {}) {
  const istekler = [];
  t.mock.method(globalThis, "fetch", async (adres, { headers, body } = {}) => {
    istekler.push({ adres: String(adres), yetki: headers?.Authorization, body });
    if (String(adres).startsWith("https://oauth2.googleapis.com/")) return Response.json({ access_token: "servis", expires_in: 3600 }, { status: jetonDurumu });
    return String(adres).endsWith(":commit") ? Response.json({}) : new Response("", { status: 404 });
  });
  return istekler;
}

test("servis hesabı yokken okuma durur, Firestore'a hiç gidilmez", async (t) => {
  delete process.env.FIREBASE_SERVIS_HESABI;
  t.mock.method(console, "error", () => {});
  const istekler = taklit(t);
  await assert.rejects(hakKullan(kisi), { kod: 503 });
  assert.equal(istekler.length, 0);
});

test("servis hesabıyla yazılır; jeton alınamazsa okuma durur, alınan jeton yeniden kullanılır", async (t) => {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  process.env.FIREBASE_SERVIS_HESABI = JSON.stringify({ client_email: "s@demo", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) });
  t.mock.method(console, "error", () => {});
  taklit(t, { jetonDurumu: 500 });
  await assert.rejects(hakKullan(kisi), { kod: 503 });
  const istekler = taklit(t);
  await hakKullan(kisi);
  await hakKullan(kisi);
  assert.equal(istekler.filter((i) => i.adres.startsWith("https://oauth2")).length, 1);
  assert.ok(istekler.filter((i) => i.yetki).every((i) => i.yetki === "Bearer servis"));
});
