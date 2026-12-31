import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { GestureDetector, GestureHandlerRootView, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IkonDugme } from "@/components/ortak/arayuz";
import { useGeri } from "@/lib/arayuz/useGeri";
import { RENK } from "@/lib/arayuz/tema";
import { fotoPaylas, saklananFoto } from "@/lib/fis/dosya";
import { useStore } from "@/lib/veri/useStore";

const EN_BUYUK = 6;
const YAKIN = 2.5;

/** Fişin fotoğrafı tam ekranda: iki parmakla ya da çift dokunuşla büyür, büyükken kaydırılır. */
export default function FotoSayfasi() {
  const geri = useGeri();
  const { top } = useSafeAreaInsets();
  const { cekim, fis } = useLocalSearchParams<{ cekim?: string; fis?: string }>();
  const [foto] = useState(() => (fis ? saklananFoto(fis) : useStore.getState().kuyruk.find((c) => c.id === cekim)?.foto));
  const alan = useSharedValue({ en: 0, boy: 0 });
  const olcek = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);

  /** Fotoğrafı verilen noktayı yerinde tutarak büyütür; kenarı ekranın içine girmez. */
  const git = (yeni: number, dx: number, dy: number, yumusak = false) => {
    "worklet";
    const { en, boy } = alan.get();
    const o = Math.min(EN_BUYUK, Math.max(1, yeni));
    const [sx, sy] = [(en * (o - 1)) / 2, (boy * (o - 1)) / 2];
    const [tx, ty] = [Math.min(sx, Math.max(-sx, dx)), Math.min(sy, Math.max(-sy, dy))];
    olcek.set(yumusak ? withTiming(o) : o);
    x.set(yumusak ? withTiming(tx) : tx);
    y.set(yumusak ? withTiming(ty) : ty);
  };
  const noktada = (yeni: number, nx: number, ny: number, yumusak?: boolean) => {
    "worklet";
    const { en, boy } = alan.get();
    const o = Math.min(EN_BUYUK, Math.max(1, yeni));
    const [mx, my] = [nx - en / 2, ny - boy / 2];
    const oran = o / olcek.get();
    git(o, mx - (mx - x.get()) * oran, my - (my - y.get()) * oran, yumusak);
  };

  const buyut = usePinchGesture({ onUpdate: (e) => { "worklet"; noktada(olcek.get() * e.scaleChange, e.focalX, e.focalY); } });
  const kaydir = usePanGesture({ averageTouches: true, onUpdate: (e) => { "worklet"; git(olcek.get(), x.get() + e.changeX, y.get() + e.changeY); } });
  const ciftDokun = useTapGesture({ numberOfTaps: 2, onDeactivate: (e) => { "worklet"; if (olcek.get() > 1) git(1, 0, 0, true); else noktada(YAKIN, e.x, e.y, true); } });
  const hareket = useSimultaneousGestures(ciftDokun, buyut, kaydir);
  const stil = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: olcek.get() }] }));

  return (
    <GestureHandlerRootView style={s.ekran}>
      <GestureDetector gesture={hareket}>
        <View style={s.esnek} onLayout={(e) => alan.set({ en: e.nativeEvent.layout.width, boy: e.nativeEvent.layout.height })}>
          {foto && <Animated.Image source={{ uri: foto.uri }} resizeMode="contain" accessibilityLabel="Fişin fotoğrafı" style={[s.esnek, stil]} />}
        </View>
      </GestureDetector>
      <View style={[s.ust, { top: top + 12 }]} pointerEvents="box-none">
        <IkonDugme ad="kapat" etiket="Kapat" bas={geri} zemin={RENK.cizgi} />
        {foto && <IkonDugme ad="paylas" etiket="Fotoğrafı paylaş" bas={() => { fotoPaylas(foto).catch(() => {}); }} zemin={RENK.cizgi} />}
      </View>
    </GestureHandlerRootView>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  esnek: { flex: 1 },
  ust: { position: "absolute", left: 12, right: 12, flexDirection: "row", justifyContent: "space-between" },
});
