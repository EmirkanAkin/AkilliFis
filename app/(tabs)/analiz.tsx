import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Line, Path } from "react-native-svg";

import { BosDurum, Dugme, Tutar, Yazi, Yukleniyor, titret } from "../../components/ortak/arayuz";
import { KategoriTasi } from "../../components/fis/Satirlar";
import { birikim, donemFisleri, kategoriDagilimi, type Donem } from "../../lib/istatistik";
import { kategoriStili } from "../../lib/kategoriler";
import { paraYaz } from "../../lib/para";
import { AYLAR } from "../../lib/tarih";
import { KENAR, MENU_YERI, RENK } from "../../lib/tema";
import { useStore } from "../../lib/veri/useStore";

const DONEMLER: { id: Donem; ad: string; bu: string; gecen: string }[] = [
  { id: "BU HAFTA", ad: "Hafta", bu: "Bu hafta", gecen: "Geçen hafta" },
  { id: "BU AY", ad: "Ay", bu: "Bu ay", gecen: "Geçen ay" },
  { id: "BU YIL", ad: "Yıl", bu: "Bu yıl", gecen: "Geçen yıl" },
];

export default function Analiz() {
  const router = useRouter();
  const kaydirma = useRef<ScrollViewInstance>(null);
  const { top, bottom } = useSafeAreaInsets();
  const tumFisler = useStore((d) => d.tumFisler);
  const isFislerLoaded = useStore((d) => d.isFislerLoaded);
  const [donem, setDonem] = useState<Donem>("BU AY");
  const veri = useMemo(() => birikim(tumFisler, donem), [tumFisler, donem]);
  const dagilim = useMemo(() => kategoriDagilimi(donemFisleri(tumFisler, donem)), [tumFisler, donem]);
  useFocusEffect(useCallback(() => kaydirma.current?.scrollTo({ y: 0, animated: false }), []));

  if (!isFislerLoaded && tumFisler.length === 0) return <Yukleniyor />;
  if (tumFisler.length === 0) {
    return (
      <View style={[s.ekran, s.icerik, { paddingTop: top, paddingBottom: bottom + MENU_YERI }]}>
        <BosDurum baslik="Karşılaştıracak harcama yok" metin="İlk fişinden sonra paranın nereye gittiğini burada görürsün.">
          <Dugme metin="Fiş tara" ikon="kamera" tur="vurgu" boy="buyuk" bas={() => router.push("/kamera")} />
        </BosDurum>
      </View>
    );
  }

  const { bu, gecen } = DONEMLER.find((d) => d.id === donem)!;
  const { yuzde } = veri;
  const baslik = !veri.toplam ? `${bu} henüz harcama yok`
    : yuzde === null ? `${bu} ${paraYaz(veri.toplam, 0)} TL harcadın`
    : yuzde === 0 ? `${gecen} bugünle hemen hemen aynı harcadın`
    : yuzde > 200 ? `${gecen} bugüne göre ${paraYaz(veri.toplam - veri.oncekiToplam, 0)} TL daha çok harcadın`
    : `${gecen} bugüne göre %${Math.abs(yuzde)} daha ${yuzde < 0 ? "az" : "çok"} harcadın`;
  return (
    <ScrollView ref={kaydirma} style={s.ekran} showsVerticalScrollIndicator={false} contentContainerStyle={[s.icerik, { paddingTop: top + 18, paddingBottom: bottom + MENU_YERI }]}>
      <View style={s.donemler}>
        {DONEMLER.map(({ id, ad }) => (
          <Pressable key={id} accessibilityRole="button" aria-selected={id === donem} onPress={() => { titret(); setDonem(id); }} style={[s.donem, id === donem && s.donemAktif]}>
            <Yazi kalin="kalin" renk={id === donem ? RENK.vurguUstu : RENK.soluk}>{ad}</Yazi>
          </Pressable>
        ))}
      </View>
      <Yazi boy={28} kalin="baslik" accessibilityRole="header" style={s.baslik}>{baslik}</Yazi>
      <Cizim veri={veri} donem={donem} />
      <View>
        <Yazi boy={18} kalin="kalin" accessibilityRole="header" style={s.altBaslik}>Nereye gitti?</Yazi>
        {dagilim.map(({ ad, tutar, oran }) => (
          <View key={ad} style={s.kategori} accessible accessibilityLabel={`${ad}: ${paraYaz(tutar)} TL, %${Math.round(oran * 100)}`}>
            <KategoriTasi kategori={ad} />
            <View style={s.esnek}>
              <View style={s.kategoriUst}>
                <Yazi boy={16} kalin="kalin" numberOfLines={1} style={s.esnek}>{ad}</Yazi>
                <Tutar deger={tutar} />
              </View>
              <View style={s.yol}><View style={[s.dolu, { width: `${(oran / dagilim[0].oran) * 100}%`, backgroundColor: kategoriStili(ad).renk }]} /></View>
            </View>
          </View>
        ))}
        {dagilim.length === 0 && <Yazi boy={16} renk={RENK.soluk}>Bu dönemde harcama yok.</Yazi>}
      </View>
    </ScrollView>
  );
}

const BOY = 180;
type Veri = ReturnType<typeof birikim>;

/** Bugüne kadarki harcama (dolu çizgi) ve önceki dönem (noktalı çizgi). */
function Cizim({ veri, donem }: { veri: Veri; donem: Donem }) {
  const [en, setEn] = useState(0);
  const { buDonem, oncekiDonem, simdi, toplam, oncekiToplam, oncekiBas, uzunluk } = veri;
  const bugun = new Date();
  const [buAd, gecenAd, basAd] = donem === "BU HAFTA" ? ["Bu hafta", "Geçen hafta", "Pazartesi"]
    : donem === "BU AY" ? [AYLAR[bugun.getMonth()], AYLAR[oncekiBas.getMonth()], `1 ${AYLAR[bugun.getMonth()]}`]
    : [String(bugun.getFullYear()), String(oncekiBas.getFullYear()), "Ocak"];

  const enCok = Math.max(toplam, oncekiDonem.at(-1)?.toplam ?? 0, 1);
  // Uçtaki nokta kesilmesin diye iki yanda boşluk kalır.
  const x = (gun: number) => 6 + (gun / Math.max(1, uzunluk - 1)) * (en - 16);
  const y = (t: number) => BOY - 6 - (t / enCok) * (BOY - 18);
  const yol = (noktalar: Veri["buDonem"], sonGun: number) =>
    `M${x(0)} ${y(0)}${noktalar.map((n) => `H${x(n.gun)}V${y(n.toplam)}`).join("")}H${x(Math.max(sonGun, noktalar.at(-1)?.gun ?? 0))}`;
  const buYol = yol(buDonem, simdi);
  const bugunX = x(simdi);
  return (
    <View onLayout={(e) => setEn(e.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={`${buAd}: ${paraYaz(toplam, 0)} TL.${oncekiToplam ? ` ${gecenAd}, aynı güne kadar: ${paraYaz(oncekiToplam, 0)} TL.` : ""}`}>
      <View style={s.aciklama}>
        <View style={s.aciklamaOge}><View style={s.duzCizgi} /><Yazi boy={14} kalin="kalin">{buAd} {paraYaz(toplam, 0)} TL</Yazi></View>
        {oncekiDonem.length > 0 && <View style={s.aciklamaOge}><View style={s.noktalar}>{[0, 1, 2].map((i) => <View key={i} style={s.nokta} />)}</View><Yazi boy={14} renk={RENK.soluk}>{gecenAd}, aynı gün {paraYaz(oncekiToplam, 0)} TL</Yazi></View>}
      </View>
      {en > 0 && (
        <Svg width={en} height={BOY}>
          <Line x1={6} y1={y(0)} x2={en} y2={y(0)} stroke={RENK.cizgi} strokeWidth={1} />
          {oncekiDonem.length > 0 && <Path d={yol(oncekiDonem, uzunluk - 1)} stroke={RENK.gecen} strokeWidth={2} strokeDasharray="1 5" strokeLinecap="round" fill="none" />}
          {buDonem.length > 0 && (
            <>
              <Path d={`${buYol}V${y(0)}Z`} fill={RENK.vurgu} fillOpacity={0.14} />
              <Path d={buYol} stroke={RENK.vurgu} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" fill="none" />
              <Circle cx={bugunX} cy={y(toplam)} r={6} fill={RENK.vurgu} stroke={RENK.zemin} strokeWidth={3} />
            </>
          )}
        </Svg>
      )}
      <View style={s.eksen}>
        {/* Bugün dönemin başındaysa iki yazı üst üste gelmesin. */}
        {bugunX > 130 && <Yazi boy={13} renk={RENK.soluk}>{basAd}</Yazi>}
        <Yazi boy={13} renk={RENK.soluk} style={[s.bugun, { left: Math.min(Math.max(0, bugunX - 30), Math.max(0, en - 60)) }]}>Bugün</Yazi>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  icerik: { gap: 16, paddingHorizontal: KENAR },
  esnek: { flex: 1, minWidth: 0 },
  donemler: { flexDirection: "row", padding: 4, borderRadius: 16, backgroundColor: RENK.panel },
  donem: { flex: 1, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 12 },
  donemAktif: { backgroundColor: RENK.yazi },
  baslik: { letterSpacing: -0.5 },
  aciklama: { flexDirection: "row", flexWrap: "wrap", columnGap: 20, rowGap: 4, marginBottom: 10 },
  aciklamaOge: { flexDirection: "row", alignItems: "center", gap: 8 },
  duzCizgi: { width: 18, height: 4, borderRadius: 2, backgroundColor: RENK.vurgu },
  noktalar: { flexDirection: "row", justifyContent: "space-between", width: 18 },
  nokta: { width: 4, height: 4, borderRadius: 2, backgroundColor: RENK.gecen },
  eksen: { height: 22, justifyContent: "center", paddingLeft: 6 },
  bugun: { position: "absolute", width: 60, textAlign: "center" },
  altBaslik: { marginBottom: 6 },
  kategori: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 60 },
  kategoriUst: { flexDirection: "row", gap: 10 },
  yol: { height: 8, marginTop: 5, borderRadius: 4, backgroundColor: RENK.cizgi },
  dolu: { height: 8, borderRadius: 4 },
});
