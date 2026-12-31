import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";

import type { Alis } from "@/lib/hesap/fiyat";
import { paraYaz } from "@/lib/hesap/para";
import { gunAy, gunAyYil, tarihOku } from "@/lib/hesap/tarih";
import { RENK } from "@/lib/arayuz/tema";
import { Yazi, titret } from "@/components/ortak/arayuz";

const BOY = 132;
/** Birim fiyatın zamanla değişimi. Dokunulan noktanın alışı üstte yazar; aynı bilgi alttaki listede de vardır. */
export function FiyatCizimi({ alislar }: { alislar: Alis[] }) {
  const [en, setEn] = useState(0);
  const [secili, setSecili] = useState<number | null>(null);
  const noktalar = alislar.filter((a) => a.birim === alislar[0].birim && tarihOku(a.tarih)).reverse();
  if (noktalar.length < 2) return null;

  const an = (a: Alis) => tarihOku(a.tarih)!.getTime();
  const [bas, son] = [an(noktalar[0]), an(noktalar[noktalar.length - 1])];
  const fiyatlar = noktalar.map((a) => a.birimFiyat);
  const [enAz, enCok] = [Math.min(...fiyatlar), Math.max(...fiyatlar)];
  // Hepsi aynı günse noktalar eşit aralıkla dizilir.
  const x = (i: number) => 8 + (son > bas ? (an(noktalar[i]) - bas) / (son - bas) : i / (noktalar.length - 1)) * (en - 16);
  const y = (f: number) => (enCok > enAz ? 14 + ((enCok - f) / (enCok - enAz)) * (BOY - 28) : BOY / 2);
  const i = secili !== null && secili < noktalar.length ? secili : noktalar.length - 1;
  const secilen = noktalar[i];
  const enYakin = (px: number) => noktalar.reduce((e, _, k) => (Math.abs(x(k) - px) < Math.abs(x(e) - px) ? k : e), 0);
  return (
    <View onLayout={(e) => setEn(e.nativeEvent.layout.width)}>
      <View style={s.ust}>
        <Yazi boy={14} renk={RENK.soluk} numberOfLines={1} style={s.esnek}>{gunAyYil(secilen.tarih)}, {secilen.magaza}</Yazi>
        <Yazi kalin="kalin">{paraYaz(secilen.birimFiyat)} TL</Yazi>
      </View>
      <Pressable
        accessibilityRole="image"
        accessibilityLabel={`Fiyat değişimi: ${gunAyYil(noktalar[0].tarih)} ${paraYaz(fiyatlar[0])} TL, ${gunAyYil(noktalar[noktalar.length - 1].tarih)} ${paraYaz(fiyatlar[fiyatlar.length - 1])} TL`}
        onPress={(e) => { titret(); setSecili(enYakin(e.nativeEvent.locationX)); }}
        style={s.alan}
      >
        {en > 0 && (
          <View pointerEvents="none">
            <Svg width={en} height={BOY}>
              <Line x1={x(i)} y1={0} x2={x(i)} y2={BOY} stroke={RENK.cizgi} strokeWidth={1} />
              <Path d={noktalar.map((a, k) => `${k ? "L" : "M"}${x(k)} ${y(a.birimFiyat)}`).join("")} stroke={RENK.vurgu} strokeWidth={2} strokeLinejoin="round" fill="none" />
              {noktalar.map((a, k) => <Circle key={k} cx={x(k)} cy={y(a.birimFiyat)} r={k === i ? 6 : 4} fill={RENK.vurgu} stroke={RENK.zemin} strokeWidth={2} />)}
            </Svg>
          </View>
        )}
      </Pressable>
      <View style={s.ust}>
        <Yazi boy={13} renk={RENK.soluk}>{gunAy(noktalar[0].tarih)}</Yazi>
        <Yazi boy={13} renk={RENK.soluk}>{gunAy(noktalar[noktalar.length - 1].tarih)}</Yazi>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  ust: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  esnek: { flex: 1 },
  alan: { height: BOY, marginVertical: 6 },
});
