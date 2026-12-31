import { useRouter } from "expo-router";
import { useCallback, useDeferredValue, useMemo, useState } from "react";
import { Pressable, ScrollView, SectionList, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AramaKutusu, BosDurum, Dugme, Tutar, Yazi, Yukleniyor, titret } from "../../components/ortak/arayuz";
import { BaglantiNotu } from "../../components/ortak/BaglantiNotu";
import { FisSilModal } from "../../components/fis/FisSilModal";
import { FisSatiri } from "../../components/fis/Satirlar";
import { kategoriAdi } from "../../lib/kategoriler";
import { aramaMetni, fisteAra } from "../../lib/istatistik";
import { paraOku } from "../../lib/para";
import { ayBasligi, gunBasligi } from "../../lib/tarih";
import { KENAR, MENU_YERI, RENK } from "../../lib/tema";
import { useStore, type Fis } from "../../lib/veri/useStore";

const TUMU = "Tümü";

export default function Harcamalar() {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const tumFisler = useStore((d) => d.tumFisler);
  const isFislerLoaded = useStore((d) => d.isFislerLoaded);
  const [secilen, setSecilen] = useState(TUMU);
  const [arama, setArama] = useState("");
  const gecikmeli = useDeferredValue(arama); // yazarken klavye beklemesin
  const [silinecekFisId, setSilinecekFisId] = useState<string | null>(null);

  const kategoriler = useMemo(() => {
    const adet = new Map<string, number>();
    for (const f of tumFisler) adet.set(kategoriAdi(f.kategori), (adet.get(kategoriAdi(f.kategori)) ?? 0) + 1);
    return [...adet].sort((a, b) => b[1] - a[1]).map(([ad]) => ad);
  }, [tumFisler]);
  // Seçili kategorinin son fişi silinirse "Tümü"ne döner.
  const filtre = kategoriler.includes(secilen) ? secilen : TUMU;

  const gunler = useMemo(() => {
    const aranan = aramaMetni(gecikmeli.trim());
    const aylar = new Map<string, number>();
    const harita = new Map<string, { gun: string; ay: string; ayBasi: boolean; toplam: number; data: { fis: Fis; bulunan?: string }[] }>();
    for (const f of tumFisler) {
      const kategori = kategoriAdi(f.kategori);
      if (filtre !== TUMU && kategori !== filtre) continue;
      const uyan = fisteAra(f, kategori, aranan);
      if (!uyan) continue;
      const ay = ayBasligi(f.tarih);
      const grup = harita.get(f.tarih) ?? { gun: gunBasligi(f.tarih), ay, ayBasi: !aylar.has(ay), toplam: 0, data: [] };
      const t = paraOku(f.toplam_tutar) ?? 0;
      grup.data.push({ fis: f, bulunan: uyan.urun });
      grup.toplam += t;
      aylar.set(ay, (aylar.get(ay) ?? 0) + t);
      harita.set(f.tarih, grup);
    }
    return [...harita.values()].map((g) => ({ ...g, ayToplami: aylar.get(g.ay)! }));
  }, [tumFisler, filtre, gecikmeli]);
  const fisAc = useCallback((id: string) => router.push({ pathname: "/urundetay", params: { id } }), [router]);

  if (!isFislerLoaded && tumFisler.length === 0) return <Yukleniyor />;
  const bos = tumFisler.length === 0;
  return (
    <View style={[s.ekran, { paddingTop: top + 18 }]}>
      <View style={s.ust}>
        <View style={s.baslik}>
          <Yazi boy={26} kalin="baslik" accessibilityRole="header">Harcamalar</Yazi>
          {!bos && <Dugme metin="Fiyatlar" ikon="etiket" boy="kucuk" etiket="Ürün fiyatları" bas={() => router.push("/fiyatlar")} />}
        </View>
        {!bos && <AramaKutusu etiket="Mağaza ya da ürün ara" deger={arama} yaz={setArama} />}
      </View>
      {bos ? (
        <View style={[s.bos, { paddingBottom: bottom + MENU_YERI }]}>
          <BosDurum baslik="Henüz harcama yok" metin="Taradığın ve elle eklediğin fişler ay ay burada durur.">
            <Dugme metin="Fiş tara" ikon="kamera" tur="vurgu" boy="buyuk" bas={() => router.push("/kamera")} />
          </BosDurum>
        </View>
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={s.haplar} contentContainerStyle={s.haplarIc}>
            {[TUMU, ...kategoriler].map((ad) => {
              const aktif = ad === filtre;
              return (
                <Pressable key={ad} accessibilityRole="button" aria-selected={aktif} onPress={() => { titret(); setSecilen(ad); }} style={[s.hap, aktif && s.hapAktif]}>
                  <Yazi kalin="kalin" renk={aktif ? RENK.vurguUstu : RENK.yazi}>{ad}</Yazi>
                </Pressable>
              );
            })}
          </ScrollView>
          <SectionList
            sections={gunler}
            keyExtractor={({ fis }) => fis.id}
            renderItem={({ item }) => <FisSatiri {...item} ac={fisAc} sil={setSilinecekFisId} tarihsiz />}
            renderSectionHeader={({ section }) => (
              <>
                {section.ayBasi && (
                  <View style={s.ay}>
                    <Yazi boy={18} kalin="kalin" accessibilityRole="header">{section.ay}</Yazi>
                    <Tutar deger={section.ayToplami} />
                  </View>
                )}
                <View style={[s.gun, !section.ayBasi && s.gunCizgi]}>
                  <Yazi boy={14} kalin="kalin" renk={RENK.soluk} accessibilityRole="header">{section.gun}</Yazi>
                  {section.data.length > 1 && <Tutar deger={section.toplam} boy={14} renk={RENK.soluk} />}
                </View>
              </>
            )}
            ListHeaderComponent={<View style={s.not}><BaglantiNotu /></View>}
            ListEmptyComponent={<Yazi boy={16} renk={RENK.soluk} style={s.sonucYok}>Buna uyan harcama yok.</Yazi>}
            contentContainerStyle={{ paddingHorizontal: KENAR, paddingBottom: bottom + MENU_YERI }}
            showsVerticalScrollIndicator={false}
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={7}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          />
        </>
      )}
      <FisSilModal fisId={silinecekFisId} kapat={() => setSilinecekFisId(null)} />
    </View>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  ust: { gap: 12, paddingHorizontal: KENAR },
  baslik: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: -6 },
  bos: { flex: 1, paddingHorizontal: KENAR },
  haplar: { flexGrow: 0, flexShrink: 0, marginTop: 12 },
  haplarIc: { gap: 8, paddingHorizontal: KENAR },
  hap: { height: 44, justifyContent: "center", paddingHorizontal: 16, borderRadius: 22, backgroundColor: RENK.panel },
  hapAktif: { backgroundColor: RENK.yazi },
  ay: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12, paddingTop: 8, paddingBottom: 6, backgroundColor: RENK.zemin },
  gun: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12, paddingTop: 10 },
  gunCizgi: { marginTop: 6, borderTopWidth: 1, borderTopColor: RENK.cizgi },
  not: { paddingTop: 12 },
  sonucYok: { paddingTop: 32, textAlign: "center" },
});
