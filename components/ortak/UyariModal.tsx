import type { ReactNode } from "react";
import { Modal, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PERDE, RENK } from "../../lib/tema";
import { Dugme, Yazi } from "./arayuz";

export interface UyariButonu { metin: string; bas: () => void; ana?: boolean; sil?: boolean }
interface Ozellikler {
  acik: boolean;
  baslik: string;
  mesaj: string;
  butonlar: UyariButonu[];
  mesgul?: boolean;
  /** İki düğmeyi yan yana değil alt alta dizer. */
  altAlta?: boolean;
  children?: ReactNode;
  kapat: () => void;
}

/** Onay, hata ve bilgi pencerelerinin tek görünümü. Metin ekrana sığmazsa kayar, düğmeler hep görünür. */
export function UyariModal({ acik, baslik, mesaj, butonlar, mesgul, altAlta, children, kapat }: Ozellikler) {
  const { top, bottom } = useSafeAreaInsets();
  const yanYana = butonlar.length === 2 && !altAlta;
  return (
    <Modal visible={acik} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => { if (!mesgul) kapat(); }}>
      <View style={[s.zemin, { paddingTop: top + 16, paddingBottom: bottom + 16 }]}>
        <View style={s.kutu} accessibilityRole="alert">
          <ScrollView style={s.metin} contentContainerStyle={s.metinIc} alwaysBounceVertical={false}>
            <Yazi boy={22} kalin="baslik">{baslik}</Yazi>
            <Yazi boy={16} renk={RENK.soluk}>{mesaj}</Yazi>
            {children}
          </ScrollView>
          <View style={[s.butonlar, yanYana && s.yanYana]}>
            {butonlar.map(({ metin, bas, ana, sil }) => (
              <Dugme key={metin} metin={metin} bas={bas} tur={sil ? "sil" : ana || butonlar.length === 1 ? "vurgu" : "cizgili"} mesgul={mesgul && ana} pasif={mesgul && !ana} style={yanYana && s.esnek} />
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  zemin: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 22, backgroundColor: PERDE.pencere },
  metin: { flexGrow: 0, flexShrink: 1 },
  metinIc: { gap: 10 },
  kutu: { width: "100%", maxWidth: 420, maxHeight: "100%", gap: 10, padding: 22, borderRadius: 24, borderWidth: 1, borderColor: RENK.cizgi, backgroundColor: RENK.panel },
  butonlar: { gap: 10, marginTop: 10 },
  yanYana: { flexDirection: "row" },
  esnek: { flex: 1 },
});
