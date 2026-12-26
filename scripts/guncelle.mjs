// Uygulama içi güncelleme yayınlar: telefonlar bir sonraki açılışta APK indirmeden alır.
//   npm run guncelle -- "Kısa açıklama"
import { execFileSync, execSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const aciklama = process.argv[2];
if (!aciklama) throw new Error('Açıklama yaz: npm run guncelle -- "Ne değişti"');
// Deneme sunucusu ayarı .env içinde açık kalsa bile pakete girmez.
const env = { ...process.env, EXPO_PUBLIC_EMULATOR: "" };
const calistir = (komut) => execSync(komut, { stdio: "inherit", env });
if (execSync("git status --porcelain -- .", { encoding: "utf8" }).trim()) throw new Error("Önce değişiklikleri commit et.");
calistir("node scripts/apk-imza.mjs");
calistir("npx expo export --platform android --output-dir dist --clear");

// Yanlış ayarla (deneme sunucusu, eksik adres) çıkan paket telefonlara gitmesin.
const klasor = "dist/_expo/static/js/android";
const paket = readFileSync(join(klasor, readdirSync(klasor).find((ad) => ad.endsWith(".hbc"))), "latin1");
for (const metin of ["https://akillifis-api.vercel.app", "akillifis.firebaseapp.com", ".apps.googleusercontent.com"]) if (!paket.includes(metin)) throw new Error(`Pakette "${metin}" yok; .env dosyasını denetle.`);
for (const metin of ["demo-akillifis", "AQ.Ab"]) if (paket.includes(metin)) throw new Error(`Pakette "${metin}" var; deneme ayarı açık kalmış.`);

// eas doğrudan çalıştırılır; açıklama kabuktan geçmez.
execFileSync(process.execPath, [
  execSync("npm root -g", { encoding: "utf8" }).trim() + "/eas-cli/bin/run",
  "update", "--channel", "main", "--platform", "android", "--environment", "preview", "--skip-bundler", "--input-dir", "dist", "--message", aciklama, "--non-interactive",
], { stdio: "inherit" });
