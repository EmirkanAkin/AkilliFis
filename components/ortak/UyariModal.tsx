import type { ReactNode } from "react";
import { Modal, StyleSheet, View } from "react-native";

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

/** Onay, hata ve bilgi pencerelerinin tek görünümü. */
export function UyariModal({ acik, baslik, mesaj, butonlar, mesgul, altAlta, children, kapat }: Ozellikler) {
  const yanYana = butonlar.length === 2 && !altAlta;
  return (
    <Modal visible={acik} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => { if (!mesgul) kapat(); }}>
      <View style={s.zemin}>
        <View style={s.kutu} accessibilityRole="alert">
          <Yazi boy={22} kalin="baslik">{baslik}</Yazi>
          <Yazi boy={16} renk={RENK.soluk}>{mesaj}</Yazi>
          {children}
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
  kutu: { width: "100%", maxWidth: 420, gap: 10, padding: 22, borderRadius: 24, borderWidth: 1, borderColor: RENK.cizgi, backgroundColor: RENK.panel },
  butonlar: { gap: 10, marginTop: 10 },
  yanYana: { flexDirection: "row" },
  esnek: { flex: 1 },
});
