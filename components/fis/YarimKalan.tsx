import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { paraYaz } from "@/lib/hesap/para";
import { RENK } from "@/lib/arayuz/tema";
import { taslakToplami, type Cekim } from "@/lib/fis/kuyruk";
import { useStore } from "@/lib/veri/useStore";
import { Dugme, Yazi } from "@/components/ortak/arayuz";
import { CekimSilModal } from "./CekimSilModal";

/** Çekilip daha kaydedilmemiş fişleri ana sayfada hatırlatır. */
export function YarimKalan() {
  const router = useRouter();
  const kuyruk = useStore((d) => d.kuyruk);
  const okuma = useStore((d) => d.okuma);
  const [silinecek, setSilinecek] = useState<string | null>(null);
  if (!kuyruk.length) return null;

  const tek = kuyruk.length === 1 ? kuyruk[0] : null;
  const say = (uyar: (c: Cekim) => unknown) => kuyruk.filter(uyar).length;
  const ozet = ([["Kontrol edilecek", say((c) => c.fis)], ["okunacak", say((c) => !c.fis && !c.hata)], ["okunamayan", say((c) => c.hata)]] as const)
    .filter(([, adet]) => adet).map(([ad, adet]) => `${ad}: ${adet}`).join(", ");
  const { baslik, alt } = !tek ? { baslik: `${kuyruk.length} fiş seni bekliyor`, alt: ozet[0].toLocaleUpperCase("tr-TR") + ozet.slice(1) }
    : tek.fis ? { baslik: "Kaydetmediğin bir fiş var", alt: `${tek.fis.magazaAdi || "Mağaza adı yok"}, ${paraYaz(taslakToplami(tek.fis))} TL` }
    : tek.hata ? { baslik: "Bir fiş okunamadı", alt: tek.hata }
    : okuma.okunan === tek.id ? { baslik: "Fişin okunuyor", alt: "Birkaç saniye sürer." }
    : { baslik: "Okunmayı bekleyen bir fiş var", alt: okuma.not ?? tek.foto?.pdf ?? "Sırası gelince okunacak." };
  return (
    <View style={s.kutu}>
      <View accessibilityLiveRegion="polite">
        <Yazi boy={16} kalin="kalin">{baslik}</Yazi>
        <Yazi boy={14} renk={RENK.soluk}>{alt}</Yazi>
      </View>
      <View style={s.yanYana}>
        {tek && <Dugme metin="Sil" tur="cizgili" boy="kucuk" etiket="Bekleyen fişi sil" bas={() => setSilinecek(tek.id)} />}
        <Dugme metin={!tek ? "Listeyi aç" : tek.fis ? "Kontrol et" : "Aç"} tur="vurgu" boy="kucuk" bas={() => { if (tek) router.push({ pathname: tek.fis ? "/kontrol" : "/cekim", params: { id: tek.id } }); else router.push("/bekleyenler"); }} style={s.esnek} />
      </View>
      <CekimSilModal id={silinecek} kapat={() => setSilinecek(null)} />
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { gap: 12, padding: 16, borderRadius: 18, backgroundColor: RENK.panel },
  yanYana: { flexDirection: "row", gap: 10 },
  esnek: { flex: 1 },
});
