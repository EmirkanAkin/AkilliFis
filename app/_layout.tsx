import { useFonts } from "expo-font";
import * as QuickActions from "expo-quick-actions";
import { Stack, useRouter } from "expo-router";
import { DarkTheme, ThemeProvider } from "expo-router/react-navigation";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, useState } from "react";
import { AppState, Platform } from "react-native";

import { Guncelleme } from "../components/ortak/Guncelleme";
import { kuyruguGetir, simdiOku } from "../lib/veri/cekimler";
import { dinle } from "../lib/veri/oturum";
import { RENK, YAZI } from "../lib/tema";
import { useStore } from "../lib/veri/useStore";

SplashScreen.preventAutoHideAsync().catch(() => {});
SystemUI.setBackgroundColorAsync(RENK.zemin).catch(() => {}); // klavye açılırken arkadan siyah görünmesin

const TEMA = { ...DarkTheme, colors: { ...DarkTheme.colors, background: RENK.zemin, card: RENK.panel } };
const MODAL = { presentation: "modal", animation: "slide_from_bottom" } as const;
const SEFFAF = { presentation: "transparentModal", animation: "fade", contentStyle: { backgroundColor: "transparent" } } as const;

export default function RootLayout() {
  const router = useRouter();
  const [okundu, setOkundu] = useState(useStore.persist.hasHydrated());
  const [kuyrukGeldi, setKuyrukGeldi] = useState(false);
  const [yaziGeldi, yaziHatasi] = useFonts({
    [YAZI.duz]: require("../assets/fonts/Figtree-Regular.ttf"),
    [YAZI.orta]: require("../assets/fonts/Figtree-Medium.ttf"),
    [YAZI.kalin]: require("../assets/fonts/Figtree-SemiBold.ttf"),
    [YAZI.baslik]: require("../assets/fonts/Figtree-Bold.ttf"),
  });
  const hazir = okundu && kuyrukGeldi && (yaziGeldi || !!yaziHatasi);

  // Kayıtlı profil okunmadan yönlendirme yapmayız; yoksa kurulum ekranı bir an görünür.
  useEffect(() => useStore.persist.onFinishHydration(() => setOkundu(true)), []);
  useEffect(() => { kuyruguGetir().finally(() => setKuyrukGeldi(true)); }, []);
  useEffect(() => {
    if (!hazir) return;
    SplashScreen.hideAsync().catch(() => {});
    return dinle();
  }, [hazir]);
  // Bekleyen fişler uygulama açılınca, öne gelince ve internet gelince okunur.
  useEffect(() => {
    if (!hazir) return;
    simdiOku();
    const abonelik = AppState.addEventListener("change", (durum) => { if (durum === "active") simdiOku(); });
    return () => abonelik.remove();
  }, [hazir]);

  useEffect(() => {
    if (!hazir || Platform.OS === "web") return;
    const ios = Platform.OS === "ios";
    QuickActions.setItems([
      { id: "kamera_ac", title: "Hızlı Fiş Tara", subtitle: "Kamerayı aç", icon: ios ? "symbol:camera" : undefined },
      { id: "manuel_ekle", title: "Elle Ekle", subtitle: "Harcamayı yazarak gir", icon: ios ? "symbol:square.and.pencil" : undefined },
    ]).catch(() => {});
    const git = (eylem: QuickActions.Action | null | undefined) => {
      if (!eylem || !useStore.getState().kuruldu) return;
      if (eylem.id === "kamera_ac") router.push("/kamera");
      if (eylem.id === "manuel_ekle") router.push("/manuelfis");
    };
    const ilk = setTimeout(() => git(QuickActions.initial), 300);
    const abonelik = QuickActions.addListener(git);
    return () => { clearTimeout(ilk); abonelik.remove(); };
  }, [hazir, router]);

  if (!hazir) return null;
  return (
    <ThemeProvider value={TEMA}>
      <Stack screenOptions={{ headerShown: false, animation: "slide_from_right", contentStyle: { backgroundColor: RENK.zemin } }}>
        <Stack.Screen name="index" options={{ animation: "none" }} />
        <Stack.Screen name="ilkgiris" />
        <Stack.Screen name="ilkgiris-butce" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="kamera" options={MODAL} />
        <Stack.Screen name="cekim" options={MODAL} />
        <Stack.Screen name="bekleyenler" />
        <Stack.Screen name="foto" options={{ animation: "fade" }} />
        <Stack.Screen name="urundetay" />
        <Stack.Screen name="fisdogrulama" />
        <Stack.Screen name="manuelfis" options={MODAL} />
        <Stack.Screen name="gizlilik" />
        <Stack.Screen name="fiyatlar" />
        <Stack.Screen name="urun" />
        <Stack.Screen name="butceler" />
        <Stack.Screen name="duzenli" />
        <Stack.Screen name="butcemodal" options={SEFFAF} />
        <Stack.Screen name="isimmodal" options={SEFFAF} />
      </Stack>
      <Guncelleme />
      <StatusBar style="light" />
    </ThemeProvider>
  );
}
