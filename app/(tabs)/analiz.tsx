import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Line, Path } from "react-native-svg";

import { BosDurum, Dugme, IkonDugme, Tutar, Yazi, Yukleniyor, titret } from "../../components/ortak/arayuz";
import { KategoriTasi } from "../../components/fis/Satirlar";
import { ZamSatiri } from "../../components/fiyat/Satirlar";
import { fiyatDefteri } from "../../lib/fiyat";
import { birikim, butceDurumu, butceNotu, donemFisleri, donemGunu, enCokGeri, kategoriDagilimi, type Donem } from "../../lib/istatistik";
import { kategoriStili } from "../../lib/kategoriler";
import { paraYaz } from "../../lib/para";
import { AYLAR, haftaAraligi } from "../../lib/tarih";
import { KENAR, MENU_YERI, RENK } from "../../lib/tema";
import { useStore } from "../../lib/veri/useStore";

const DONEMLER: { id: Donem; ad: string; bu: string; gecen: string; onceki: string }[] = [
  { id: "BU HAFTA", ad: "Hafta", bu: "Bu hafta", gecen: "Geçen hafta", onceki: "Önceki haftaya" },
  { id: "BU AY", ad: "Ay", bu: "Bu ay", gecen: "Geçen ay", onceki: "Önceki aya" },
  { id: "BU YIL", ad: "Yıl", bu: "Bu yıl", gecen: "Geçen yıl", onceki: "Önceki yıla" },
];
/** "14-20 Aralık", "Kasım 2026" ya da "2025". */
const donemAdi = (donem: Donem, bas: Date) => (donem === "BU HAFTA" ? haftaAraligi(bas) : donem === "BU AY" ? `${AYLAR[bas.getMonth()]} ${bas.getFullYear()}` : String(bas.getFullYear()));

export default function Analiz() {
  const router = useRouter();
  const kaydirma = useRef<ScrollViewInstance>(null);
  const { top, bottom } = useSafeAreaInsets();
  const tumFisler = useStore((d) => d.tumFisler);
  const { kategori_butce, kararlar } = useStore((d) => d.ayarlar);
  const isFislerLoaded = useStore((d) => d.isFislerLoaded);
  const [donem, setDonem] = useState<Donem>("BU AY");
  /** Kaç dönem geriye bakılıyor? 0: içinde bulunduğumuz dönem. */
  const [geri, setGeri] = useState(0);
  const enCok = useMemo(() => enCokGeri(tumFisler, donem), [tumFisler, donem]);
  const { veri, dagilim } = useMemo(() => {
    const gun = donemGunu(donem, geri);
    return { veri: birikim(tumFisler, donem, gun, geri > 0), dagilim: kategoriDagilimi(donemFisleri(tumFisler, donem, gun)) };
  }, [tumFisler, donem, geri]);
  /** Bütçe aylıktır; yalnız içinde bulunulan ayda karşılaştırılır. */
  const butceler = useMemo(() => new Map(donem === "BU AY" && !geri ? butceDurumu(tumFisler, kategori_butce).map((b) => [b.ad, b.kalan]) : []), [tumFisler, kategori_butce, donem, geri]);
  const { zamlar, sorular } = useMemo(() => fiyatDefteri(tumFisler, kararlar), [tumFisler, kararlar]);
  const urunAc = useCallback((id: string) => router.push({ pathname: "/urun", params: { id } }), [router]);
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

  const { bu, gecen, onceki } = DONEMLER.find((d) => d.id === donem)!;
  const { yuzde } = veri;
  const gore = geri ? `${onceki} göre` : `${gecen} bugüne göre`;
  const baslik = !veri.toplam ? (geri ? "Bu dönemde harcama yok" : `${bu} henüz harcama yok`)
    : geri && yuzde === null ? `${paraYaz(veri.toplam, 0)} TL harcadın`
    : geri && yuzde === 0 ? `${gore} hemen hemen aynı harcadın`
    : yuzde === null ? `${bu} ${paraYaz(veri.toplam, 0)} TL harcadın`
    : yuzde === 0 ? `${gecen} bugünle hemen hemen aynı harcadın`
    : yuzde > 200 ? `${gore} ${paraYaz(veri.toplam - veri.oncekiToplam, 0)} TL daha çok harcadın`
    : `${gore} %${Math.abs(yuzde)} daha ${yuzde < 0 ? "az" : "çok"} harcadın`;
  return (
    <ScrollView ref={kaydirma} style={s.ekran} showsVerticalScrollIndicator={false} contentContainerStyle={[s.icerik, { paddingTop: top + 18, paddingBottom: bottom + MENU_YERI }]}>
      <View style={s.donemler}>
        {DONEMLER.map(({ id, ad }) => (
          <Pressable key={id} accessibilityRole="button" aria-selected={id === donem} onPress={() => { titret(); setDonem(id); setGeri(0); }} style={[s.donem, id === donem && s.donemAktif]}>
            <Yazi kalin="kalin" renk={id === donem ? RENK.vurguUstu : RENK.soluk}>{ad}</Yazi>
          </Pressable>
        ))}
      </View>
      <View style={s.gecis}>
        <IkonDugme ad="sol" etiket="Önceki dönem" bas={() => setGeri(geri + 1)} pasif={geri >= enCok} />
        <Yazi boy={16} kalin="kalin" accessibilityLiveRegion="polite">{geri ? donemAdi(donem, veri.bas) : bu}</Yazi>
        <IkonDugme ad="sag" etiket="Sonraki dönem" bas={() => setGeri(geri - 1)} pasif={geri === 0} />
      </View>
      <Yazi boy={28} kalin="baslik" accessibilityRole="header" style={s.baslik}>{baslik}</Yazi>
      <Cizim veri={veri} donem={donem} bitti={geri > 0} />
      <View>
        <View style={s.baslikSatiri}>
          <Yazi boy={18} kalin="kalin" accessibilityRole="header">Nereye gitti?</Yazi>
          <Dugme metin="Bütçeler" boy="kucuk" etiket="Kategori bütçeleri" bas={() => router.push("/butceler")} />
        </View>
        {dagilim.map(({ ad, tutar, oran }) => {
          const kalan = butceler.get(ad);
          const not = kalan === undefined ? "" : butceNotu(kalan);
          return (
          <View key={ad} style={s.kategori} accessible accessibilityLabel={`${ad}: ${paraYaz(tutar)} TL, %${Math.round(oran * 100)}${not && `. Bütçesi: ${not}`}`}>
            <KategoriTasi kategori={ad} />
            <View style={s.esnek}>
              <View style={s.kategoriUst}>
                <Yazi boy={16} kalin="kalin" numberOfLines={1} style={s.esnek}>{ad}</Yazi>
                <Tutar deger={tutar} />
              </View>
              <View style={s.yol}><View style={[s.dolu, { width: `${(oran / dagilim[0].oran) * 100}%`, backgroundColor: kategoriStili(ad).renk }]} /></View>
              {not !== "" && <Yazi boy={13} renk={kalan! < 0 ? RENK.hata : RENK.soluk} style={s.butceNotu}>{kalan! > 0 ? `Bütçesinden ${not}` : kalan! < 0 ? `Bütçesini ${not}` : not}</Yazi>}
            </View>
          </View>
          );
        })}
        {dagilim.length === 0 && <Yazi boy={16} renk={RENK.soluk}>Bu dönemde harcama yok.</Yazi>}
      </View>
      <View>
        <View style={s.baslikSatiri}>
          <Yazi boy={18} kalin="kalin" accessibilityRole="header">Zam gelenler</Yazi>
          <Dugme metin="Fiyatlar" boy="kucuk" bas={() => router.push("/fiyatlar")} />
        </View>
        {zamlar.slice(0, 3).map((zam) => <ZamSatiri key={zam.urun.id} zam={zam} ac={urunAc} />)}
        {zamlar.length === 0 && <Yazi boy={16} renk={RENK.soluk}>Aynı ürünü yeniden alıp daha çok ödediğinde burada görürsün.</Yazi>}
        {sorular.length > 0 && <Yazi boy={14} renk={RENK.soluk} style={s.butceNotu}>{sorular.length} üründe emin olamadık, Fiyatlar sayfasında soruyoruz.</Yazi>}
      </View>
    </ScrollView>
  );
}

const BOY = 180;
type Veri = ReturnType<typeof birikim>;

/** Dönemin harcaması (dolu çizgi) ve önceki dönem (noktalı çizgi). Süren dönem bugünde biter. */
function Cizim({ veri, donem, bitti }: { veri: Veri; donem: Donem; bitti: boolean }) {
  const [en, setEn] = useState(0);
  const { buDonem, oncekiDonem, simdi, toplam, oncekiToplam, bas, oncekiBas, uzunluk } = veri;
  const son = new Date(bas.getFullYear(), bas.getMonth(), bas.getDate() + simdi);
  const [buAd, gecenAd, basAd] = donem === "BU HAFTA" ? [bitti ? haftaAraligi(bas) : "Bu hafta", bitti ? haftaAraligi(oncekiBas) : "Geçen hafta", "Pazartesi"]
    : donem === "BU AY" ? [AYLAR[bas.getMonth()], AYLAR[oncekiBas.getMonth()], `1 ${AYLAR[bas.getMonth()]}`]
    : [String(bas.getFullYear()), String(oncekiBas.getFullYear()), "Ocak"];
  const sonAd = !bitti ? "Bugün" : donem === "BU HAFTA" ? "Pazar" : donem === "BU AY" ? `${son.getDate()} ${AYLAR[son.getMonth()]}` : "Aralık";

  const enCok = Math.max(toplam, oncekiDonem.at(-1)?.toplam ?? 0, 1);
  // Uçtaki nokta kesilmesin diye iki yanda boşluk kalır.
  const x = (gun: number) => 6 + (gun / Math.max(1, uzunluk - 1)) * (en - 16);
  const y = (t: number) => BOY - 6 - (t / enCok) * (BOY - 18);
  const yol = (noktalar: Veri["buDonem"], sonGun: number) =>
    `M${x(0)} ${y(0)}${noktalar.map((n) => `H${x(n.gun)}V${y(n.toplam)}`).join("")}H${x(Math.max(sonGun, noktalar.at(-1)?.gun ?? 0))}`;
  const buYol = yol(buDonem, simdi);
  const bugunX = x(simdi);
  return (
    <View onLayout={(e) => setEn(e.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={`${buAd}: ${paraYaz(toplam, 0)} TL.${oncekiToplam ? ` ${gecenAd}${bitti ? "" : ", aynı güne kadar"}: ${paraYaz(oncekiToplam, 0)} TL.` : ""}`}>
      <View style={s.aciklama}>
        <View style={s.aciklamaOge}><View style={s.duzCizgi} /><Yazi boy={14} kalin="kalin">{buAd} {paraYaz(toplam, 0)} TL</Yazi></View>
        {oncekiDonem.length > 0 && <View style={s.aciklamaOge}><View style={s.noktalar}>{[0, 1, 2].map((i) => <View key={i} style={s.nokta} />)}</View><Yazi boy={14} renk={RENK.soluk}>{gecenAd}{bitti ? "" : ", aynı gün"} {paraYaz(oncekiToplam, 0)} TL</Yazi></View>}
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
        {bugunX > 145 && <Yazi boy={13} renk={RENK.soluk}>{basAd}</Yazi>}
        <Yazi boy={13} renk={RENK.soluk} numberOfLines={1} style={[s.bugun, { left: Math.min(Math.max(0, bugunX - 45), Math.max(0, en - 90)) }]}>{sonAd}</Yazi>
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
  gecis: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginVertical: -8, marginHorizontal: -8 },
  baslik: { letterSpacing: -0.5 },
  aciklama: { flexDirection: "row", flexWrap: "wrap", columnGap: 20, rowGap: 4, marginBottom: 10 },
  aciklamaOge: { flexDirection: "row", alignItems: "center", gap: 8 },
  duzCizgi: { width: 18, height: 4, borderRadius: 2, backgroundColor: RENK.vurgu },
  noktalar: { flexDirection: "row", justifyContent: "space-between", width: 18 },
  nokta: { width: 4, height: 4, borderRadius: 2, backgroundColor: RENK.gecen },
  eksen: { height: 22, justifyContent: "center", paddingLeft: 6 },
  bugun: { position: "absolute", width: 90, textAlign: "center" },
  baslikSatiri: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 44, marginBottom: 6 },
  butceNotu: { marginTop: 4 },
  kategori: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 60, paddingVertical: 4 },
  kategoriUst: { flexDirection: "row", gap: 10 },
  yol: { height: 8, marginTop: 5, borderRadius: 4, backgroundColor: RENK.cizgi },
  dolu: { height: 8, borderRadius: 4 },
});
