import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CekimSilModal } from "@/components/fis/CekimSilModal";
import { BosDurum, Dugme, IkonDugme, UstBar, Yazi, titret } from "@/components/ortak/arayuz";
import { Ikon } from "@/components/ortak/Ikon";
import { useGeri } from "@/lib/arayuz/useGeri";
import { paraYaz } from "@/lib/hesap/para";
import { gunAy, saatliGun } from "@/lib/hesap/tarih";
import { KENAR, PERDE, RENK } from "@/lib/arayuz/tema";
import { taslakToplami, type Cekim } from "@/lib/fis/kuyruk";
import { useStore } from "@/lib/veri/useStore";

/** Çekilip daha kaydedilmemiş fişler. Okunanlar kontrol edilir, okunmayanlar sırasını bekler. */
export default function Bekleyenler() {
  const router = useRouter();
  const geri = useGeri();
  const { bottom } = useSafeAreaInsets();
  const kuyruk = useStore((d) => d.kuyruk);
  const okuma = useStore((d) => d.okuma);
  const [silinecek, setSilinecek] = useState<string | null>(null);
  return (
    <View style={s.ekran}>
      <UstBar baslik="Bekleyen fişler" geri={geri} />
      <FlatList
        data={kuyruk}
        keyExtractor={(c) => c.id}
        renderItem={({ item }) => <Satir cekim={item} okunuyor={okuma.okunan === item.id} ac={() => router.push({ pathname: item.fis ? "/kontrol" : "/cekim", params: { id: item.id } })} sil={() => setSilinecek(item.id)} />}
        ListHeaderComponent={okuma.not ? <Yazi renk={RENK.soluk} style={s.not} accessibilityLiveRegion="polite">{okuma.not}</Yazi> : undefined}
        ListEmptyComponent={<BosDurum baslik="Bekleyen fiş yok" metin="Çektiğin fişler okunana ve sen kaydedene kadar burada durur." />}
        contentContainerStyle={s.liste}
        showsVerticalScrollIndicator={false}
      />
      <View style={[s.alt, { paddingBottom: Math.max(20, bottom + 10) }]}>
        <Dugme metin="Yeni fiş çek" ikon="kamera" boy="buyuk" bas={() => router.push("/kamera")} />
      </View>
      <CekimSilModal id={silinecek} kapat={() => setSilinecek(null)} />
    </View>
  );
}

function Satir({ cekim: { an, foto, fis, hata }, okunuyor, ac, sil }: { cekim: Cekim; okunuyor: boolean; ac: () => void; sil: () => void }) {
  const baslik = fis ? fis.magazaAdi || "Mağaza adı yok" : okunuyor ? "Okunuyor" : hata ? "Okunamadı" : "Sırada";
  const alt = fis ? `${paraYaz(taslakToplami(fis))} TL${fis.tarih ? `, ${gunAy(fis.tarih)}` : ""}` : hata ?? foto?.pdf ?? `Çekildi: ${saatliGun(an)}`;
  return (
    <View style={s.satir}>
      <Pressable accessibilityRole="button" onPress={() => { titret(); ac(); }} style={({ pressed }) => [s.ic, pressed && s.basili]}>
        <View style={s.kucuk}>
          {foto && !foto.pdf ? <Image source={{ uri: foto.uri }} resizeMode="cover" style={StyleSheet.absoluteFill} /> : <Ikon ad="liste" boy={24} renk={RENK.soluk} />}
          {okunuyor && <View style={s.perde}><ActivityIndicator color={RENK.vurgu} /></View>}
        </View>
        <View style={s.esnek}>
          <Yazi boy={16} kalin="kalin" numberOfLines={1} renk={hata ? RENK.hata : RENK.yazi}>{baslik}</Yazi>
          <Yazi boy={14} renk={RENK.soluk} numberOfLines={2}>{alt}</Yazi>
          {fis && <Yazi boy={14} kalin="kalin" renk={RENK.vurgu}>Kontrol et</Yazi>}
        </View>
      </Pressable>
      <IkonDugme ad="cop" etiket={`${baslik}: sil`} bas={sil} renk={RENK.soluk} />
    </View>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  liste: { flexGrow: 1, gap: 10, paddingHorizontal: KENAR, paddingTop: 6, paddingBottom: 20 },
  not: { marginBottom: 6 },
  satir: { flexDirection: "row", alignItems: "center", paddingRight: 6, borderRadius: 18, backgroundColor: RENK.panel },
  ic: { flex: 1, flexDirection: "row", alignItems: "center", gap: 14, padding: 12 },
  kucuk: { width: 56, height: 72, alignItems: "center", justifyContent: "center", borderRadius: 12, overflow: "hidden", backgroundColor: RENK.cizgi },
  perde: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", backgroundColor: PERDE.kucukFoto },
  esnek: { flex: 1, minWidth: 0 },
  basili: { opacity: 0.6 },
  alt: { paddingHorizontal: KENAR, paddingTop: 12 },
});
