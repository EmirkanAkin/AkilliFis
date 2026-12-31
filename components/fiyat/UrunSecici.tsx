import { useMemo, useState } from "react";
import { FlatList, StyleSheet } from "react-native";

import { fiyatDefteri, type Urun } from "@/lib/hesap/fiyat";
import { aramaMetni, urundeAra } from "@/lib/hesap/istatistik";
import { RENK } from "@/lib/arayuz/tema";
import { useStore } from "@/lib/veri/useStore";
import { AltPencere } from "@/components/ortak/AltPencere";
import { Girdi, Yazi } from "@/components/ortak/arayuz";
import { FiyatSatiri } from "./Satirlar";

/** Aynı ürünün fişlerde başka adla geçen kaydını seçtirir. */
export function UrunSecici({ haric, sec, kapat }: { haric: string; sec: (u: Urun) => void; kapat: () => void }) {
  const tumFisler = useStore((d) => d.tumFisler);
  const kararlar = useStore((d) => d.ayarlar.kararlar);
  const [arama, setArama] = useState("");
  const { urunler } = fiyatDefteri(tumFisler, kararlar);
  const liste = useMemo(() => {
    const aranan = aramaMetni(arama.trim());
    return [...urunler.values()].filter((u) => u.id !== haric && urundeAra(u, aranan));
  }, [urunler, haric, arama]);
  return (
    <AltPencere acik baslik="Öbür adı seç" kapat={kapat}>
      <Girdi etiket="Ürün ara" etiketGizli value={arama} onChangeText={setArama} placeholder="Ürün ara" returnKeyType="search" />
      <FlatList
        data={liste}
        keyExtractor={(u) => u.id}
        renderItem={({ item }) => <FiyatSatiri urun={item} ac={() => { sec(item); kapat(); }} />}
        ListEmptyComponent={<Yazi renk={RENK.soluk}>Buna uyan ürün yok.</Yazi>}
        keyboardShouldPersistTaps="handled"
        style={s.liste}
      />
    </AltPencere>
  );
}

const s = StyleSheet.create({ liste: { height: 380, flexGrow: 0 } });
