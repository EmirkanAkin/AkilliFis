// Telefona APK ile kurulan parçaların listesi. Uygulama içi güncelleme bunları değiştiremez.
//   node scripts/apk-imza.mjs          liste değiştiyse hata verir
//   node scripts/apk-imza.mjs --yaz    yeni APK derlerken listeyi yeniler
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const oku = (yol) => JSON.parse(readFileSync(yol, "utf8"));
const DOSYA = "scripts/apk-imza.json";
const { expo } = oku("app.json");
// Bunlar değişse de eski APK çalışmayı sürdürür.
const { version: _v, runtimeVersion, extra: _e, web: _w, ios: _i, experiments: _x, ...yapi } = expo;
const { versionCode: _c, ...android } = yapi.android;

const parcalar = Object.entries(oku("package-lock.json").packages)
  .filter(([yol]) => yol.startsWith("node_modules/") && (yol === "node_modules/react-native"
    || ["android/build.gradle", "android/build.gradle.kts", "expo-module.config.json"].some((ad) => existsSync(`${yol}/${ad}`))))
  .map(([yol, { version }]) => `${yol.slice(13)}@${version}`)
  .sort();
const imza = { runtime: runtimeVersion, ayar: createHash("sha256").update(JSON.stringify({ ...yapi, android })).digest("hex").slice(0, 16), parcalar };

if (process.argv.includes("--yaz")) {
  writeFileSync(DOSYA, `${JSON.stringify(imza, null, 2)}\n`);
  console.log(`${DOSYA} yazıldı (${parcalar.length} parça).`);
} else if (JSON.stringify(oku(DOSYA)) !== JSON.stringify(imza)) {
  const eski = oku(DOSYA);
  console.error([
    "Bu değişiklik uygulama içi güncellemeyle gönderilemez, yeni APK gerekir:",
    ...parcalar.filter((p) => !eski.parcalar.includes(p)).map((p) => `  + ${p}`),
    ...eski.parcalar.filter((p) => !parcalar.includes(p)).map((p) => `  - ${p}`),
    ...(eski.ayar === imza.ayar ? [] : ["  app.json içindeki uygulama ayarları"]),
    "app.json'daki runtimeVersion'ı bir artır, `node scripts/apk-imza.mjs --yaz` çalıştır, APK derle.",
    "Yalnız kullanılmayan bir parça çıktıysa (- satırları) runtimeVersion aynı kalır: eldeki APK yeni paketi de çalıştırır.",
  ].join("\n"));
  process.exit(1);
}
