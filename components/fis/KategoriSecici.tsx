import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { KATEGORILER } from "@/lib/hesap/kategoriler";
import { RENK } from "@/lib/arayuz/tema";
import { AltPencere } from "@/components/ortak/AltPencere";
import { Yazi, titret } from "@/components/ortak/arayuz";
import { Ikon } from "@/components/ortak/Ikon";
import { KategoriTasi } from "./Satirlar";

const ADLAR = Object.keys(KATEGORILER);
interface Ozellikler { acik: boolean; baslik: string; secili?: string; sec: (kategori: string) => void; kapat: () => void }

export function KategoriSecici({ acik, baslik, secili, sec, kapat }: Ozellikler) {
  return (
    <AltPencere acik={acik} baslik={baslik} kapat={kapat}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {ADLAR.map((ad) => {
          const aktif = ad === secili;
          return (
            <Pressable
              key={ad}
              accessibilityRole="button"
              aria-selected={aktif}
              onPress={() => { titret(); sec(ad); kapat(); }}
              style={({ pressed }) => [s.secenek, (aktif || pressed) && s.aktif]}
            >
              <KategoriTasi kategori={ad} boy={38} />
              <View style={s.ad}><Yazi boy={16} kalin={aktif ? "kalin" : "orta"}>{ad}</Yazi></View>
              {aktif && <Ikon ad="tik" boy={22} renk={RENK.vurgu} kalinlik={2.4} />}
            </Pressable>
          );
        })}
      </ScrollView>
    </AltPencere>
  );
}

const s = StyleSheet.create({
  secenek: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 54, paddingHorizontal: 10, marginHorizontal: -10, borderRadius: 16 },
  aktif: { backgroundColor: RENK.panel },
  ad: { flex: 1 },
});
