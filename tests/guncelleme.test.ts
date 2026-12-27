import assert from "node:assert/strict";
import { test } from "node:test";

import { guncellemeDeposu } from "../lib/guncelleme.ts";

const hata = async () => { throw new Error("bağlantı yok"); };
const kur = (ek = {}) => {
  let inen = 0;
  const kaynak = { apkGerekli: async () => false, yeniVarMi: async () => false, indir: async () => { inen++; }, ...ek };
  const depo = guncellemeDeposu(kaynak);
  return { depo, kaynak, inen: () => inen };
};

test("güncelse söyler, yenisi varsa indirir, APK gerekirse onu öne alır", async () => {
  assert.equal(await kur().depo.getState().bak(), "guncel");
  const yeni = kur({ yeniVarMi: async () => true });
  assert.equal(await yeni.depo.getState().bak(), "hazir");
  assert.equal(yeni.inen(), 1);
  assert.equal(await kur({ yeniVarMi: async () => true, apkGerekli: async () => true }).depo.getState().bak(), "apk");
});

test("iki yerden birine ulaşılamazsa güncel denmez; kendiliğinden bakarken hata gösterilmez", async () => {
  for (const ek of [{ apkGerekli: hata }, { yeniVarMi: hata }, { yeniVarMi: async () => true, indir: hata }]) {
    assert.equal(await kur(ek).depo.getState().bak(), "hata");
    assert.equal(await kur(ek).depo.getState().bak(true), "bos");
  }
  assert.equal(await kur({ apkGerekli: hata, yeniVarMi: async () => true }).depo.getState().bak(), "hazir");
});

test("inmiş güncelleme sonraki başarısız denetimde kaybolmaz", async () => {
  const { depo, kaynak } = kur({ yeniVarMi: async () => true });
  await depo.getState().bak();
  kaynak.yeniVarMi = hata;
  assert.equal(await depo.getState().bak(), "hazir");
});

test("aynı anda iki kez bakılsa da bir kez indirilir; elle bakan sonucu görür", async () => {
  const { depo, inen } = kur({ yeniVarMi: async () => true });
  await Promise.all([depo.getState().bak(true), depo.getState().bak()]);
  assert.equal(inen(), 1);
  const kopuk = kur({ yeniVarMi: hata }).depo;
  await Promise.all([kopuk.getState().bak(true), kopuk.getState().bak()]);
  assert.equal(kopuk.getState().durum, "hata");
});
