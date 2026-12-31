import assert from "node:assert/strict";
import { test } from "node:test";

import { guncellemeDeposu, ilkGelen, sureli } from "../../lib/veri/guncelleme.ts";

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

test("yanıt hiç gelmezse süre dolunca biter; takılı kalan kendiliğinden bakış elle bakanı bekletmez", async () => {
  const hic = () => new Promise<never>(() => {});
  let soru = 0;
  const sureler = { sor: 30, indir: 60 };
  const gorulen: string[] = [];
  const depo = guncellemeDeposu({ apkGerekli: async () => false, yeniVarMi: () => (soru++ ? Promise.resolve(true) : hic()), indir: async () => {} }, sureler);
  depo.subscribe((d) => gorulen.push(d.durum));
  await Promise.all([depo.getState().bak(true), depo.getState().bak()]);
  assert.deepEqual([depo.getState().durum, soru], ["hazir", 2]);
  assert.deepEqual(gorulen, ["bakiyor", "iniyor", "hazir"]);
  assert.equal(await guncellemeDeposu({ apkGerekli: hic, yeniVarMi: async () => true, indir: hic }, sureler).getState().bak(), "hata");
});

test("yayın bilgisi: ilk yanıt veren adres kullanılır, takılan istek bırakılır", async (t) => {
  const birakilan: string[] = [];
  t.mock.method(globalThis, "fetch", (adres: string, { signal }: { signal: AbortSignal }) => {
    if (adres === "iyi") return Promise.resolve(new Response('{"runtime":"2"}'));
    if (adres === "yok") return Promise.resolve(new Response("", { status: 404 }));
    return new Promise((_, olmadi) => signal.addEventListener("abort", () => { birakilan.push(adres); olmadi(signal.reason); }));
  });
  assert.deepEqual(await ilkGelen(["takılı", "yok", "iyi"], 30), { runtime: "2" });
  await assert.rejects(ilkGelen(["takılı", "yok"], 30));
  assert.deepEqual(birakilan, ["takılı", "takılı"]);
  await assert.rejects(sureli(10, () => new Promise(() => {})), /Süre doldu/);
});
