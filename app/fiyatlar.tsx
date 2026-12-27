import { useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FiyatSatiri, ZamSatiri } from "../components/fiyat/Satirlar";
import { SoruKarti } from "../components/fiyat/SoruKarti";
import { BosDurum, IkonDugme, UstBar, Yazi, titret } from "../components/ortak/arayuz";
import { Ikon } from "../components/ortak/Ikon";
import { fiyatDefteri, type Urun, type Zam } from "../lib/fiyat";
import { aramaMetni } from "../lib/istatistik";
import { KENAR, RENK, YAZI } from "../lib/tema";
import { useStore } from "../lib/veri/useStore";

const BOLUMLER = [["zam", "Zam gelenler"], ["hepsi", "Bütün ürünler"]] as const;

/** Fişlerden çıkan fiyat hafızası: zam gelenler, bütün ürünler ve emin olunamayanlar. */
export default function Fiyatlar() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const tumFisler = useStore((d) => d.tumFisler);
  const kararlar = useStore((d) => d.ayarlar.kararlar);
  const [bolum, setBolum] = useState<"zam" | "hepsi">("zam");
  const [arama, setArama] = useState("");
  const { urunler, zamlar, sorular } = useMemo(() => fiyatDefteri(tumFisler, kararlar), [tumFisler, kararlar]);
  const liste = useMemo<(Zam | Urun)[]>(() => {
    if (bolum === "zam") return zamlar;
    const aranan = aramaMetni(arama.trim());
    return [...urunler.values()].filter((u) => u.adlar.some((a) => aramaMetni(a.ad).includes(aranan)));
  }, [bolum, arama, urunler, zamlar]);
  const ac = useCallback((id: string) => router.push({ pathname: "/urun", params: { id } }), [router]);

  if (!urunler.size) {
    return (
      <View style={s.ekran}>
        <UstBar baslik="Fiyatlar" geri={() => router.back()} />
        <BosDurum baslik="Henüz ürün yok" metin="Fişlerindeki ürünlerin fiyatı burada birikir. Aynı ürünü yeniden alınca farkını görürsün." />
      </View>
    );
  }
  return (
    <View style={s.ekran}>
      <UstBar baslik="Fiyatlar" geri={() => router.back()} />
      <FlatList
        data={liste}
        keyExtractor={(x) => ("urun" in x ? x.urun.id : x.id)}
        renderItem={({ item }) => ("urun" in item ? <ZamSatiri zam={item} ac={ac} /> : <FiyatSatiri urun={item} ac={ac} />)}
        ListHeaderComponent={
          <View style={s.ust}>
            {sorular.length > 0 && <SoruKarti soru={sorular[0]} kalan={sorular.length - 1} />}
            <View style={s.bolumler}>
              {BOLUMLER.map(([id, ad]) => (
                <Pressable key={id} accessibilityRole="button" aria-selected={id === bolum} onPress={() => { titret(); setBolum(id); }} style={[s.bolum, id === bolum && s.aktif]}>
                  <Yazi kalin="kalin" renk={id === bolum ? RENK.vurguUstu : RENK.soluk}>{ad}</Yazi>
                </Pressable>
              ))}
            </View>
            {bolum === "zam" ? zamlar.length > 0 && <Yazi boy={14} renk={RENK.soluk}>Son üç ayda aldıklarının, bir önceki alışına göre farkı.</Yazi> : (
              <View style={s.arama}>
                <Ikon ad="ara" renk={RENK.soluk} />
                <TextInput accessibilityLabel="Ürün ara" style={s.girdi} placeholder="Ürün ara" placeholderTextColor={RENK.soluk} cursorColor={RENK.vurgu} selectionColor={RENK.cubuk} value={arama} onChangeText={setArama} returnKeyType="search" />
                {arama !== "" && <IkonDugme ad="kapat" etiket="Aramayı temizle" bas={() => setArama("")} renk={RENK.soluk} style={s.temizle} />}
              </View>
            )}
          </View>
        }
        ListEmptyComponent={<Yazi boy={16} renk={RENK.soluk} style={s.bos}>{bolum === "zam" ? "Son üç ayda, yeniden aldığın hiçbir ürüne zam gelmemiş." : "Buna uyan ürün yok."}</Yazi>}
        contentContainerStyle={{ paddingHorizontal: KENAR, paddingBottom: bottom + 32 }}
        showsVerticalScrollIndicator={false}
        initialNumToRender={12}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      />
    </View>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  ust: { gap: 14, paddingTop: 4, paddingBottom: 8 },
  bolumler: { flexDirection: "row", padding: 4, borderRadius: 16, backgroundColor: RENK.panel },
  bolum: { flex: 1, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 12 },
  aktif: { backgroundColor: RENK.yazi },
  arama: { flexDirection: "row", alignItems: "center", gap: 12, height: 52, paddingLeft: 16, borderRadius: 16, backgroundColor: RENK.panel },
  girdi: { flex: 1, minWidth: 0, height: 52, paddingVertical: 0, color: RENK.yazi, fontFamily: YAZI.duz, fontSize: 16 },
  temizle: { marginLeft: -12 },
  bos: { paddingTop: 28, textAlign: "center" },
});
