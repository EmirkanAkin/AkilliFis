import { useRouter } from "expo-router";
import { useCallback, useDeferredValue, useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FiyatSatiri, ZamSatiri } from "../components/fiyat/Satirlar";
import { SoruKarti } from "../components/fiyat/SoruKarti";
import { AramaKutusu, BosDurum, Secenekler, UstBar, Yazi } from "../components/ortak/arayuz";
import { fiyatDefteri, type Urun, type Zam } from "../lib/fiyat";
import { aramaMetni, urundeAra } from "../lib/istatistik";
import { KENAR, RENK } from "../lib/tema";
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
  const gecikmeli = useDeferredValue(arama); // yazarken klavye beklemesin
  const { urunler, zamlar, sorular } = useMemo(() => fiyatDefteri(tumFisler, kararlar), [tumFisler, kararlar]);
  const liste = useMemo<(Zam | Urun)[]>(() => {
    if (bolum === "zam") return zamlar;
    const aranan = aramaMetni(gecikmeli.trim());
    return [...urunler.values()].filter((u) => urundeAra(u, aranan));
  }, [bolum, gecikmeli, urunler, zamlar]);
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
            <Secenekler secenekler={BOLUMLER} secili={bolum} sec={setBolum} />
            {bolum === "zam" ? zamlar.length > 0 && <Yazi boy={14} renk={RENK.soluk}>Son üç ayda aldıklarının, bir önceki alışına göre farkı.</Yazi> : <AramaKutusu etiket="Ürün ara" deger={arama} yaz={setArama} />}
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
  bos: { paddingTop: 28, textAlign: "center" },
});
