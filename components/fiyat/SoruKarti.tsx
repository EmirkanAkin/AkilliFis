import { StyleSheet, View } from "react-native";

import type { Urun } from "@/lib/hesap/fiyat";
import { gunAy } from "@/lib/hesap/tarih";
import { RENK } from "@/lib/arayuz/tema";
import { ayniUrun, farkliUrun } from "@/lib/veri/islemler";
import { Dugme, Yazi } from "@/components/ortak/arayuz";
import { birimFiyatYaz } from "./Satirlar";

/** Adları benzeyen iki ürünü sorar. Cevap gelene kadar ikisi ayrı ürün sayılır. */
export function SoruKarti({ soru: [a, b], kalan }: { soru: [Urun, Urun]; kalan: number }) {
  return (
    <View style={s.kutu}>
      <View accessibilityLiveRegion="polite">
        <Yazi boy={16} kalin="kalin">Bunlar aynı ürün mü?</Yazi>
        <Yazi boy={14} renk={RENK.soluk}>Cevabını hatırlarız.{kalan > 0 ? ` Bundan sonra ${kalan} soru daha var.` : ""}</Yazi>
      </View>
      {[a, b].map((u) => (
        <View key={u.id} style={s.urun}>
          <View style={s.esnek}>
            <Yazi kalin="kalin">{u.ad}</Yazi>
            <Yazi boy={13} renk={RENK.soluk}>{u.alislar[0].magaza}, {gunAy(u.alislar[0].tarih)}</Yazi>
          </View>
          <Yazi kalin="kalin">{birimFiyatYaz(u.alislar[0])} TL</Yazi>
        </View>
      ))}
      <View style={s.yanYana}>
        <Dugme metin="Farklı" tur="kalkik" bas={() => farkliUrun(a, b)} style={s.esnek} />
        <Dugme metin="Aynı ürün" tur="vurgu" bas={() => ayniUrun(a, b)} style={s.esnek} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { gap: 12, padding: 16, borderRadius: 18, backgroundColor: RENK.panel },
  urun: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: RENK.cizgi },
  yanYana: { flexDirection: "row", gap: 10, marginTop: 2 },
  esnek: { flex: 1, minWidth: 0 },
});
