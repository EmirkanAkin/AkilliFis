import { usePathname } from "expo-router";
import * as Updates from "expo-updates";
import { useEffect } from "react";
import { AppState, Linking } from "react-native";
import { useStore } from "zustand";

import { guncellemeDeposu, ilkGelen } from "@/lib/veri/guncelleme";
import { UyariModal } from "./UyariModal";

const YAYIN = "https://github.com/EmirkanAkin/AkilliFis/releases/latest/download";
/** Yayın sayfasına ulaşılamazsa aynı bilgi depodan okunur. */
const APK_BILGISI = [`${YAYIN}/apk.json`, "https://raw.githubusercontent.com/EmirkanAkin/AkilliFis/HEAD/release.json"];
const ARALIK = 30 * 60_000;
// Fiş girerken araya girmesin: yalnız ana sekmelerde sorulur.
const SEKMELER = ["/", "/harcamalar", "/analiz", "/profil"];

const depo = guncellemeDeposu({
  apkGerekli: async () => Number((await ilkGelen(APK_BILGISI)).runtime) > Number(Updates.runtimeVersion),
  yeniVarMi: async () => (await Updates.checkForUpdateAsync()).isAvailable,
  indir: Updates.fetchUpdateAsync,
});

/** Güncellemenin durumu. Açılışta expo-updates'in kendi indirdiği paket de "hazır" sayılır. */
export function useGuncelleme() {
  const { isUpdatePending, downloadedUpdate } = Updates.useUpdates();
  const { durum, ertelendi, bak, ertele } = useStore(depo);
  const bilgi = downloadedUpdate?.manifest as { extra?: { expoClient?: { version?: string } } } | undefined;
  return { durum: isUpdatePending && durum !== "apk" ? "hazir" : durum, yeniSurum: bilgi?.extra?.expoClient?.version, ertelendi, bak, ertele } as const;
}

/** Yeni sürümü arka planda indirir. APK gerekmedikçe yalnız "yeniden başlat" sorulur; sorulmazsa sonraki açılışta geçer. */
export function Guncelleme() {
  const { durum, yeniSurum, ertelendi, ertele } = useGuncelleme();
  const yol = usePathname();

  useEffect(() => {
    if (!Updates.isEnabled) return;
    let son = 0;
    const bak = () => {
      if (Date.now() - son < ARALIK) return;
      son = Date.now();
      depo.getState().bak(true);
    };
    bak();
    const abonelik = AppState.addEventListener("change", (d) => d === "active" && bak());
    return () => abonelik.remove();
  }, []);

  const apk = durum === "apk";
  const sonra = () => ertele(true);
  const uygula = () => {
    ertele(true);
    if (apk) Linking.openURL(`${YAYIN}/AkilliFis.apk`).catch(() => {});
    else Updates.reloadAsync().catch(() => {});
  };
  return (
    <UyariModal
      acik={(durum === "hazir" || apk) && !ertelendi && SEKMELER.includes(yol)}
      baslik={apk ? "Yeni sürüm çıktı" : yeniSurum ? `${yeniSurum} sürümü hazır` : "Güncelleme hazır"}
      mesaj={apk ? "Bu sürüm bir kereliğine yeniden kurulum istiyor. İndirince üstüne kur, kayıtların durur." : "Yenilikler indirildi. Uygulama bir saniyeliğine yeniden açılacak."}
      kapat={sonra}
      butonlar={[{ metin: "Sonra", bas: sonra }, { metin: apk ? "İndir" : "Güncelle", bas: uygula, ana: true }]}
    />
  );
}
