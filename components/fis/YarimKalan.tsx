import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import { paraYaz } from "../../lib/para";
import { RENK } from "../../lib/tema";
import { taslakVar } from "../../lib/veri/taslak";
import { useStore } from "../../lib/veri/useStore";
import { Dugme, Yazi } from "../ortak/arayuz";

/** Kaydedilmemiş fişi ya da okunamamış fotoğrafı ana sayfada hatırlatır. */
export function YarimKalan() {
  const router = useRouter();
  const fis = useStore((d) => d.tempFis);
  const foto = useStore((d) => d.foto);
  const { taslagiTemizle, setFoto } = useStore.getState();
  const fisVar = taslakVar(fis);
  if (!fisVar && !foto) return null;
  const tutar = fis.toplamTutar || fis.urunler.reduce((t, u) => t + u.fiyat, 0);
  return (
    <View style={s.kutu}>
      <View>
        <Yazi boy={16} kalin="kalin">{fisVar ? "Kaydetmediğin bir fiş var" : "Okunmayı bekleyen bir fiş var"}</Yazi>
        <Yazi boy={14} renk={RENK.soluk}>{fisVar ? `${fis.magazaAdi || "Mağaza adı yok"}, ${paraYaz(tutar)} TL` : foto?.pdf ?? "Fotoğrafı duruyor, yeniden okutabilirsin."}</Yazi>
      </View>
      <View style={s.yanYana}>
        <Dugme metin="Sil" tur="cizgili" boy="kucuk" etiket={fisVar ? "Kaydetmediğin fişi sil" : "Okunmayı bekleyen fişi sil"} bas={() => (fisVar ? taslagiTemizle() : setFoto(null))} />
        <Dugme metin={fisVar ? "Kontrol et" : "Aç"} tur="vurgu" boy="kucuk" bas={() => router.push(fisVar ? "/fisdogrulama" : "/kamera")} style={s.esnek} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { gap: 12, padding: 16, borderRadius: 18, backgroundColor: RENK.panel },
  yanYana: { flexDirection: "row", gap: 10 },
  esnek: { flex: 1 },
});
