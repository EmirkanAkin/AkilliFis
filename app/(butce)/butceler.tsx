import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { KategoriTasi } from "@/components/fis/Satirlar";
import { AltPencere } from "@/components/ortak/AltPencere";
import { Dugme, Girdi, UstBar, Yazi, titret } from "@/components/ortak/arayuz";
import { butceAzaldi, butceDurumu, butceNotu, butceToplami, donemFisleri, FIS_BUTCESI, gruplaDagilim } from "@/lib/hesap/istatistik";
import { KATEGORILER, kategoriStili } from "@/lib/hesap/kategoriler";
import { kurusla, paraGirdi, paraKisa, paraOku } from "@/lib/hesap/para";
import { KENAR, RENK } from "@/lib/arayuz/tema";
import { kategoriButcesiYaz } from "@/lib/veri/islemler";
import { useStore } from "@/lib/veri/useStore";

/** Kategorilerin aylık bütçesi ve bu ay harcananı. */
export default function Butceler() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const tumFisler = useStore((d) => d.tumFisler);
  const butceler = useStore((d) => d.ayarlar.kategori_butce);
  const aylik = paraOku(useStore((d) => d.butce)) ?? 0;
  const [acik, setAcik] = useState<string | null>(null);
  // Market fişinin içindeki türler Market'in altında durur; aynı para iki satırda görünmez.
  const durum = useMemo(() => {
    const gruplar = gruplaDagilim(donemFisleri(tumFisler, "BU AY"));
    const altta = new Map<string, number>();
    for (const g of gruplar) for (const a of g.alt) altta.set(a.ad, (altta.get(a.ad) ?? 0) + a.tutar);
    const hepsi = butceDurumu(tumFisler, butceler, Object.keys(KATEGORILER));
    // Türün market dışında da harcaması varsa bütçesi kendi satırında yazar, burada yinelenmez.
    const yalnizAltta = (ad: string) => hepsi.some((k) => k.ad === ad && kurusla(k.harcanan - (altta.get(ad) ?? 0)) <= 0);
    return hepsi.flatMap((k) => {
      const alt = (gruplar.find((g) => g.ad === k.ad)?.alt ?? []).map((a) => ({ ...a, butce: yalnizAltta(a.ad) ? butceler[a.ad] ?? 0 : 0 }));
      const disarida = kurusla(k.harcanan - (altta.get(k.ad) ?? 0));
      if (!altta.has(k.ad)) return [{ ...k, alt, icinde: 0 }];
      if (disarida <= 0) return []; // tamamı Market fişlerinde: yalnız orada görünür
      // Bütçesi varsa bütçe hepsini sayar; Market'tekinin ne kadar olduğu altında yazar.
      return [k.butce ? { ...k, alt, icinde: altta.get(k.ad)! } : { ...k, harcanan: disarida, alt, icinde: 0 }];
    });
  }, [tumFisler, butceler]);
  const toplam = butceToplami(butceler);
  const ozet = !toplam ? "Bir kategoriye dokunup aylık bütçesini yaz."
    : toplam > aylik ? `Bunların toplamı ${paraKisa(toplam)}\u00a0TL; aylık bütçeni ${paraKisa(kurusla(toplam - aylik))}\u00a0TL aşıyor.`
    : `Bunların toplamı ${paraKisa(toplam)}\u00a0TL, aylık bütçen ${paraKisa(aylik)}\u00a0TL.`;
  return (
    <View style={s.ekran}>
      <UstBar baslik="Kategori bütçeleri" geri={() => router.back()} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[s.icerik, { paddingBottom: bottom + 32 }]}>
        <Yazi boy={16} renk={RENK.soluk} style={s.ozet}>{ozet}</Yazi>
        {durum.map(({ ad, harcanan, butce, kalan, alt, icinde }) => (
          <View key={ad} style={s.grup}>
          <Pressable accessibilityRole="button" onPress={() => { titret(); setAcik(ad); }} style={({ pressed }) => [s.satir, pressed && s.basili]}>
            <KategoriTasi kategori={ad} />
            <View style={s.esnek}>
              <View style={s.ust}>
                <Yazi boy={16} kalin="kalin" numberOfLines={1} style={s.esnek}>{ad}</Yazi>
                <Yazi kalin="kalin" renk={butce ? RENK.yazi : RENK.soluk}>{paraKisa(harcanan)}{butce ? ` / ${paraKisa(butce)}` : ""} TL</Yazi>
              </View>
              {butce > 0 && (
                <>
                  <View style={s.yol}><View style={[s.dolu, { width: `${Math.min(100, (harcanan / butce) * 100)}%` }, butceAzaldi(harcanan, butce) && s.azaldi, kalan < 0 && s.asildi]} /></View>
                  <Yazi boy={13} renk={kalan < 0 ? RENK.hata : butceAzaldi(harcanan, butce) ? RENK.uyari : RENK.soluk}>{butceNotu(kalan)}{icinde > 0 ? `. ${paraKisa(icinde)} TL'si market fişlerinde` : ""}</Yazi>
                </>
              )}
            </View>
          </Pressable>
          {alt.map((a) => {
            const altButce = a.butce;
            return (
            <Pressable key={a.ad} accessibilityRole="button" accessibilityLabel={`${ad} içinde ${a.ad}: ${paraKisa(a.tutar)} TL${altButce ? `, bütçesi ${paraKisa(altButce)} TL` : ""}`} onPress={() => { titret(); setAcik(a.ad); }} style={({ pressed }) => [s.alt, pressed && s.basili]}>
              <View style={[s.nokta, { backgroundColor: kategoriStili(a.ad).renk }]} />
              <Yazi numberOfLines={1} style={s.esnek}>{a.ad}</Yazi>
              <Yazi boy={14} kalin="orta" renk={!altButce ? RENK.soluk : a.tutar > altButce ? RENK.hata : butceAzaldi(a.tutar, altButce) ? RENK.uyari : RENK.yazi}>{paraKisa(a.tutar)}{altButce ? ` / ${paraKisa(altButce)}` : ""} TL</Yazi>
            </Pressable>
            );
          })}
          </View>
        ))}
      </ScrollView>
      {acik && <ButcePenceresi key={acik} kategori={acik} butce={butceler[acik] ?? 0} kapat={() => setAcik(null)} />}
    </View>
  );
}

function ButcePenceresi({ kategori, butce, kapat }: { kategori: string; butce: number; kapat: () => void }) {
  const [tutar, setTutar] = useState(butce ? paraKisa(butce) : "");
  const n = paraOku(tutar) ?? 0;
  const kaydet = () => {
    if (n <= 0) return;
    kategoriButcesiYaz(kategori, n);
    kapat();
  };
  return (
    <AltPencere acik baslik={`${kategori} bütçesi`} kapat={kapat}>
      <Girdi etiket="Aylık bütçe" value={tutar} onChangeText={(t) => setTutar((eski) => paraGirdi(t, eski))} autoFocus keyboardType="decimal-pad" maxLength={14} placeholder="Örn. 4.000" birim="TL" onSubmitEditing={kaydet} />
      {FIS_BUTCESI.includes(kategori) && <Yazi boy={13} renk={RENK.soluk}>{kategori} fişlerinin tamamı sayılır. İçindeki ürünler kendi kategorilerinde de görünür.</Yazi>}
      <View style={s.butonlar}>
        {butce > 0 && <Dugme metin="Kaldır" tur="kalkik" boy="buyuk" bas={() => { kategoriButcesiYaz(kategori, null); kapat(); }} />}
        <Dugme metin="Kaydet" tur="vurgu" boy="buyuk" pasif={n <= 0} bas={kaydet} style={s.esnek} />
      </View>
    </AltPencere>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  icerik: { paddingHorizontal: KENAR, paddingTop: 4 },
  ozet: { marginBottom: 8 },
  esnek: { flex: 1, minWidth: 0 },
  satir: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 64, paddingVertical: 8 },
  grup: { borderBottomWidth: 1, borderBottomColor: RENK.cizgi },
  alt: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, marginLeft: 58 },
  nokta: { width: 8, height: 8, borderRadius: 4 },
  azaldi: { backgroundColor: RENK.uyari },
  basili: { opacity: 0.6 },
  ust: { flexDirection: "row", gap: 10 },
  yol: { height: 8, marginTop: 6, marginBottom: 4, borderRadius: 4, overflow: "hidden", backgroundColor: RENK.cizgi },
  dolu: { height: 8, borderRadius: 4, backgroundColor: RENK.vurgu },
  asildi: { backgroundColor: RENK.hata },
  butonlar: { flexDirection: "row", gap: 12 },
});
