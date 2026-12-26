import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, { Circle, G } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ayOzeti, donemFisleri, haftalikGunler, kategoriDagilimi, type Donem } from "../../lib/istatistik";
import { kategoriStili } from "../../lib/kategoriler";
import { paraYaz } from "../../lib/para";
import { useStore } from "../../store/useStore";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const CEVRE = 2 * Math.PI * 70;
const GUNLER = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

function KategoriBar({ color, title, amount, oran }: { color: string; title: string; amount: string; oran: number }) {
  return (
    <View style={styles.kategoriBarKapsayici}>
      <View style={styles.kategoriBarUst}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: color }} />
          <Text style={styles.kategoriBarIsim}>{title}</Text>
        </View>
        <Text style={styles.kategoriBarTutar}>{amount} TL</Text>
      </View>
      <View style={styles.kategoriBarZemin}>
        <View style={[styles.kategoriBarDolgu, { backgroundColor: color, width: `${oran * 100}%` }]} />
      </View>
    </View>
  );
}

export default function AnalizScreen() {
  const insets = useSafeAreaInsets();
  const [animValue] = useState(() => new Animated.Value(0));
  const scrollRef = useRef<ScrollView>(null);

  const isim = useStore((d) => d.isim);
  const tumFisler = useStore((d) => d.tumFisler);
  const tumUrunler = useStore((d) => d.tumUrunler);
  const isFislerLoaded = useStore((d) => d.isFislerLoaded);

  const [aktifSekme, setAktifSekme] = useState<Donem>("BU AY");
  const [seciliBar, setSeciliBar] = useState<number | null>(null);

  const ozet = useMemo(() => ayOzeti(tumFisler), [tumFisler]);
  const barGrafik = useMemo(() => haftalikGunler(tumFisler), [tumFisler]);
  const segments = useMemo(
    () => kategoriDagilimi(donemFisleri(tumFisler, aktifSekme), tumUrunler).map((k) => ({ ...k, color: kategoriStili(k.ad).renk })),
    [tumFisler, tumUrunler, aktifSekme],
  );
  const toplamHarcama = segments.reduce((t, k) => t + k.tutar, 0);

  // Halka yalnız sekme değişince yeniden açılır; arka plan güncellemelerinde oynamaz.
  useEffect(() => {
    animValue.setValue(0);
    const anim = Animated.timing(animValue, { toValue: -CEVRE, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    anim.start();
    return () => anim.stop();
  }, [aktifSekme, animValue]);

  useFocusEffect(
    useCallback(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }, []),
  );

  const sekmeDegistir = (sekme: Donem) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setAktifSekme(sekme);
    setSeciliBar(null);
  };

  if (!isFislerLoaded && tumFisler.length === 0) {
    return (
      <View
        style={[
          styles.anaEkran,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color="#1DB954" />
      </View>
    );
  }

  if (tumFisler.length === 0) {
    return (
      <ScrollView
        ref={scrollRef}
        style={styles.anaEkran}
        contentContainerStyle={[styles.scrollIcerikBos, { paddingTop: insets.top + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerKapsayici}>
          <Text style={styles.ustBaslik}>ANALİZ</Text>
          <Text style={styles.sayfaBaslik}>İstatistikler</Text>
        </View>

        <View style={styles.ortaIcerikBos}>
          <View style={styles.merkezGrafikKapsayici}>
            <View style={styles.daireDis}>
              <View style={styles.daireIc}>
                <View style={styles.daireMerkez}>
                  <Ionicons
                    name="pie-chart-outline"
                    size={32}
                    color="rgba(255,255,255,0.15)"
                  />
                </View>
              </View>
              <View style={[styles.ucusanIkon, { top: -10, right: 10 }]}>
                <Ionicons
                  name="trending-up"
                  size={18}
                  color="rgba(255,255,255,0.2)"
                />
              </View>
              <View style={[styles.ucusanIkon, { bottom: 10, left: 10 }]}>
                <Ionicons
                  name="bar-chart-outline"
                  size={18}
                  color="rgba(255,255,255,0.2)"
                />
              </View>
            </View>
          </View>

          <View style={styles.mesajKapsayiciBos}>
            <Text style={styles.baslikMetniBos}>
              Analiz için yeterli veri yok
            </Text>
            <Text style={styles.aciklamaMetniBos}>
              En az bir fiş taradıktan sonra grafikler burada görünecek
            </Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  const pieData = segments.map((seg, i) => ({
    ...seg,
    length: seg.oran * CEVRE,
    offset: -segments.slice(0, i).reduce((t, x) => t + x.oran, 0) * CEVRE,
  }));

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.anaEkran}
      contentContainerStyle={{ paddingTop: insets.top + 20 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerKapsayici}>
        <Text style={styles.ustBaslik}>ANALİZ</Text>
        <Text style={styles.sayfaBaslik}>
          {ozet.durum === "az" ? "Harika gidiyorsun," : "Harcamaların,"}{"\n"}
          <Text style={styles.isimVurgu}>{isim}</Text>
        </Text>
      </View>

      {(ozet.durum === "az" || ozet.durum === "fazla") && (
        <LinearGradient
          colors={
            ozet.durum === "az"
              ? ["rgba(29, 185, 84, 0.12)", "rgba(29, 185, 84, 0.06)"]
              : ["rgba(255, 107, 107, 0.12)", "rgba(255, 107, 107, 0.06)"]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.kupaKarti,
            {
              borderColor:
                ozet.durum === "az"
                  ? "rgba(29, 185, 84, 0.20)"
                  : "rgba(255, 107, 107, 0.20)",
            },
          ]}
        >
          <Text style={styles.kupaIkon}>
            {ozet.durum === "az" ? "🏆" : "⚠️"}
          </Text>
          <View style={styles.kupaMetinAlani}>
            <Text style={styles.kupaBaslik}>
              Geçen ayın aynı gününe göre %{ozet.yuzde} daha {ozet.durum === "az" ? "az" : "fazla"} harcadın
            </Text>
            <Text style={styles.kupaAltMetin}>
              {paraYaz(Math.abs(ozet.fark))} TL {ozet.durum === "az" ? "daha az" : "daha fazla"}
            </Text>
          </View>
          <Ionicons
            name={ozet.durum === "az" ? "trending-down" : "trending-up"}
            size={18}
            color={ozet.durum === "az" ? "#1DB954" : "#FF6B6B"}
          />
        </LinearGradient>
      )}

      <View style={styles.zamanSekmeleri}>
        {(["BU HAFTA", "BU AY", "BU YIL"] as const).map((sekme) => (
          <TouchableOpacity
            key={sekme}
            style={
              aktifSekme === sekme ? styles.sekmeAktif : styles.sekmeInaktif
            }
            onPress={() => sekmeDegistir(sekme)}
            activeOpacity={0.7}
          >
            <Text
              style={
                aktifSekme === sekme
                  ? styles.sekmeMetinAktif
                  : styles.sekmeMetinInaktif
              }
            >
              {sekme}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.kartKapsayici}>
        <View style={styles.kartHeader}>
          <View>
            <Text style={styles.kartUstBaslik}>TOPLAM HARCAMA</Text>
            <Text style={styles.kartBuyukTutar}>
              {paraYaz(toplamHarcama)} TL
            </Text>
          </View>
        </View>

        <View style={styles.grafikAlani}>
          <Svg width="200" height="200" viewBox="0 0 200 200">
            <G rotation="-90" origin="100, 100">
              {pieData.map((seg) => (
                <Circle
                  key={seg.ad}
                  cx="100"
                  cy="100"
                  r="70"
                  stroke={seg.color}
                  strokeWidth="28"
                  fill="none"
                  strokeDasharray={`${seg.length} ${CEVRE}`}
                  strokeDashoffset={seg.offset}
                />
              ))}
              <AnimatedCircle
                cx="100"
                cy="100"
                r="70"
                stroke="#18181B"
                strokeWidth="30"
                fill="none"
                strokeDasharray={CEVRE}
                strokeDashoffset={animValue}
              />
            </G>
          </Svg>
          <View style={styles.pieMerkez}>
            <Text style={styles.pieMerkezUst}>TOPLAM</Text>
            <Text style={styles.pieMerkezMiktar}>
              {paraYaz(toplamHarcama, 0)}
            </Text>
            <Text style={styles.pieMerkezTL}>TL</Text>
          </View>
        </View>

        <View style={styles.legendKapsayici}>
          {segments.map((seg) => (
            <View key={seg.ad} style={styles.legendOge}>
              <View style={[styles.nokta, { backgroundColor: seg.color }]} />
              <Text style={styles.legendMetin}>
                {seg.ad} (%{Math.round(seg.oran * 100)})
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.kartKapsayici}>
        <Text style={styles.kartBaslikKucuk}>KATEGORİ DAĞILIMI</Text>
        <View style={{ marginTop: 12, gap: 12 }}>
          {segments.length > 0 ? (
            segments.map((k) => <KategoriBar key={k.ad} color={k.color} title={k.ad} amount={paraYaz(k.tutar)} oran={k.oran} />)
          ) : (
            <Text
              style={{
                color: "rgba(255,255,255,0.4)",
                textAlign: "center",
                marginVertical: 10,
              }}
            >
              Bu dönemde harcama yok.
            </Text>
          )}
        </View>
      </View>

      <View style={[styles.kartKapsayici, { marginBottom: 40 }]}>
        <Text style={styles.kartBaslikKucuk}>BU HAFTA GÜN GÜN</Text>
        <View style={styles.barChartKapsayici}>
          {barGrafik.map((item, index) => {
            const isSelected = seciliBar === index;
            return (
              <Pressable
                key={GUNLER[index]}
                accessibilityRole="button"
                accessibilityLabel={`${GUNLER[index]}: ${paraYaz(item.tutar)} TL`}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSeciliBar(isSelected ? null : index);
                }}
                style={[
                  styles.barSutun,
                  isSelected && styles.barSutunSecili,
                  { zIndex: isSelected ? 10 : 1, flex: 1 },
                ]}
              >
                {isSelected && (
                  <View style={styles.tooltipKutu}>
                    <Text style={styles.tooltipMetin}>{paraYaz(item.tutar)} TL</Text>
                  </View>
                )}
                <View style={styles.barAlan}>
                  <View style={[styles.barDolgu, { height: item.tutar > 0 ? `${Math.max(item.oran * 100, 4)}%` : 0 }]} />
                </View>
                <Text style={styles.barGun} numberOfLines={1}>
                  {GUNLER[index]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  anaEkran: { flex: 1, backgroundColor: "#121212", paddingHorizontal: 20 },
  headerKapsayici: { marginBottom: 24 },
  ustBaslik: {
    color: "rgba(255, 255, 255, 0.40)",
    fontSize: 11,
    fontWeight: "400",
    letterSpacing: 1,
    marginBottom: 4,
  },
  sayfaBaslik: {
    color: "white",
    fontSize: 22,
    fontWeight: "800",
    lineHeight: 26.4,
  },
  isimVurgu: { color: "#1DB954" },

  scrollIcerikBos: { flexGrow: 1, paddingBottom: 40 },
  ortaIcerikBos: { flex: 1, alignItems: "center", justifyContent: "center" },

  merkezGrafikKapsayici: {
    height: 180,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 30,
  },
  daireDis: {
    width: 160,
    height: 160,
    borderRadius: 80,
    borderStyle: "dashed",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  daireIc: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(255,255,255,0.02)",
    justifyContent: "center",
    alignItems: "center",
  },
  daireMerkez: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  ucusanIkon: {
    position: "absolute",
    backgroundColor: "rgba(255,255,255,0.05)",
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  mesajKapsayiciBos: { alignItems: "center", gap: 12, marginBottom: 32 },
  baslikMetniBos: {
    color: "white",
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },
  aciklamaMetniBos: {
    color: "rgba(255, 255, 255, 0.40)",
    fontSize: 14,
    fontWeight: "400",
    textAlign: "center",
    maxWidth: 280,
    lineHeight: 22,
  },
  kupaKarti: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 20,
  },
  kupaIkon: { fontSize: 24, marginRight: 12 },
  kupaMetinAlani: { flex: 1 },
  kupaBaslik: { color: "white", fontSize: 13, fontWeight: "600" },
  kupaAltMetin: {
    color: "rgba(255, 255, 255, 0.40)",
    fontSize: 11,
    marginTop: 2,
  },
  zamanSekmeleri: {
    flexDirection: "row",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 14,
    padding: 3,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  sekmeInaktif: {
    flex: 1,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  sekmeAktif: {
    flex: 1,
    height: 40,
    backgroundColor: "#1DB954",
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
    shadowColor: "#1DB954",
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  sekmeMetinInaktif: {
    color: "rgba(255, 255, 255, 0.40)",
    fontSize: 10,
    fontWeight: "500",
  },
  sekmeMetinAktif: { color: "white", fontSize: 10, fontWeight: "700" },
  kartKapsayici: {
    backgroundColor: "rgba(39, 39, 42, 0.70)",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.07)",
    padding: 21,
    marginBottom: 12,
  },
  kartHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  kartUstBaslik: {
    color: "rgba(255, 255, 255, 0.40)",
    fontSize: 10,
    letterSpacing: 1,
  },
  kartBuyukTutar: {
    color: "white",
    fontSize: 22,
    fontWeight: "800",
    marginTop: 4,
  },
  grafikAlani: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 20,
    height: 180,
  },
  pieMerkez: { position: "absolute", alignItems: "center" },
  pieMerkezUst: { color: "rgba(255, 255, 255, 0.40)", fontSize: 11 },
  pieMerkezMiktar: { color: "white", fontSize: 17, fontWeight: "800" },
  pieMerkezTL: { color: "#1DB954", fontSize: 11, fontWeight: "600" },
  legendKapsayici: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 16,
    marginTop: 10,
  },
  legendOge: { flexDirection: "row", alignItems: "center", gap: 6 },
  nokta: { width: 8, height: 8, borderRadius: 2 },
  legendMetin: { color: "rgba(255, 255, 255, 0.55)", fontSize: 11 },
  kartBaslikKucuk: {
    color: "rgba(255, 255, 255, 0.40)",
    fontSize: 12,
    letterSpacing: 1,
  },
  kategoriBarKapsayici: { gap: 4 },
  kategoriBarUst: {
    flexDirection: "row",
    justifyContent: "space-between",
    height: 18,
  },
  kategoriBarIsim: { color: "rgba(255, 255, 255, 0.70)", fontSize: 12 },
  kategoriBarTutar: { color: "white", fontSize: 12, fontWeight: "600" },
  kategoriBarZemin: {
    height: 4,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 2,
  },
  kategoriBarDolgu: { height: "100%", borderRadius: 2 },
  barChartKapsayici: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 110,
    marginTop: 16,
  },
  barSutun: {
    alignItems: "center",
    height: 110,
    justifyContent: "flex-end",
    paddingBottom: 6,
    borderRadius: 8,
  },
  barSutunSecili: { backgroundColor: "rgba(255, 255, 255, 0.05)" },
  barAlan: {
    height: 80,
    width: 20,
    justifyContent: "flex-end",
    marginBottom: 8,
  },
  barDolgu: {
    width: "100%",
    backgroundColor: "#1DB954",
    borderRadius: 4,
    opacity: 0.85,
  },
  barGun: { color: "rgba(255, 255, 255, 0.40)", fontSize: 11 },
  tooltipKutu: {
    position: "absolute",
    top: -20,
    backgroundColor: "rgba(39, 39, 42, 0.95)",
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    elevation: 6,
    alignSelf: "center",
    minWidth: 50,
    alignItems: "center",
  },
  tooltipMetin: { color: "white", fontSize: 10, fontWeight: "700" },
});
