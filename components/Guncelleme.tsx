import { usePathname } from "expo-router";
import * as Updates from "expo-updates";
import { useEffect, useState } from "react";
import { AppState, Linking } from "react-native";

import { UyariModal } from "./UyariModal";

const YAYIN = "https://github.com/EmirkanAkin/AkilliFis/releases/latest/download";
const ARALIK = 30 * 60_000;
// Fiş girerken araya girmesin: yalnız ana sekmelerde sorulur.
const SEKMELER = ["/", "/harcamalar", "/analiz", "/profil"];

/** Yeni sürümü arka planda indirir. APK gerekmedikçe yalnız "yeniden başlat" sorulur; sorulmazsa sonraki açılışta geçer. */
async function denetle() {
  const { isAvailable } = await Updates.checkForUpdateAsync();
  if (isAvailable) await Updates.fetchUpdateAsync();
}

async function yeniApkVarMi() {
  const yanit = await fetch(`${YAYIN}/apk.json`, { cache: "no-store" });
  return yanit.ok && Number((await yanit.json()).runtime) > Number(Updates.runtimeVersion);
}

export function Guncelleme() {
  const { isUpdatePending } = Updates.useUpdates();
  const [apk, setApk] = useState(false);
  const [ertelendi, setErtelendi] = useState(false);
  const yol = usePathname();

  useEffect(() => {
    if (!Updates.isEnabled) return;
    let son = 0;
    const bak = () => {
      if (Date.now() - son < ARALIK) return;
      // Açılıştaki ilk denetimi expo-updates kendisi yapar. Bağlantı yoksa sonra yeniden bakılır.
      if (son) denetle().catch(() => {});
      son = Date.now();
      yeniApkVarMi().then(setApk).catch(() => {});
    };
    bak();
    const abonelik = AppState.addEventListener("change", (durum) => durum === "active" && bak());
    return () => abonelik.remove();
  }, []);

  const sonra = () => setErtelendi(true);
  const uygula = () => {
    setErtelendi(true);
    if (apk) Linking.openURL(`${YAYIN}/AkilliFis.apk`).catch(() => {});
    else Updates.reloadAsync().catch(() => {});
  };
  return (
    <UyariModal
      acik={(isUpdatePending || apk) && !ertelendi && SEKMELER.includes(yol)}
      ikon="sparkles"
      renk="#1DB954"
      baslik={apk ? "Yeni sürüm çıktı" : "Güncelleme hazır"}
      mesaj={apk ? "Bu sürüm bir kereliğine yeniden kurulum istiyor. İndirince üstüne kur, kayıtların durur." : "Yenilikler indirildi. Uygulama bir saniyeliğine yeniden açılacak."}
      kapat={sonra}
      butonlar={[{ metin: "Sonra", bas: sonra }, { metin: apk ? "İndir" : "Güncelle", bas: uygula, tur: "ana" }]}
    />
  );
}
