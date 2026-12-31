// Sunucunun kendi Firestore yetkisi. Günlük sayaçları kullanıcılar değil yalnız sunucu yazsın diye gerekir.
// Anahtar, Google Cloud'daki servis hesabının JSON dosyasıdır; Vercel'de FIREBASE_SERVIS_HESABI değişkeninde durur, depoya konmaz.
import { importPKCS8, SignJWT } from "jose";

const YETKI = "https://www.googleapis.com/auth/datastore";
const JETON_ADRESI = "https://oauth2.googleapis.com/token";
let eldeki = { jeton: "", biter: 0 };

/** Servis hesabının geçiş jetonu; bir saat geçerlidir, bitmeden yenilenir. */
export async function servisJetonu() {
  if (process.env.FIRESTORE_EMULATOR_HOST) return "owner"; // emülatörde yönetici
  if (eldeki.biter > Date.now()) return eldeki.jeton;
  if (!process.env.FIREBASE_SERVIS_HESABI) throw new Error("FIREBASE_SERVIS_HESABI tanımlı değil");
  const { client_email, private_key } = JSON.parse(process.env.FIREBASE_SERVIS_HESABI);
  const istek = await new SignJWT({ scope: YETKI })
    .setProtectedHeader({ alg: "RS256" }).setIssuer(client_email).setAudience(JETON_ADRESI).setIssuedAt().setExpirationTime("1h")
    .sign(await importPKCS8(private_key, "RS256"));
  const yanit = await fetch(JETON_ADRESI, {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: istek }),
    signal: AbortSignal.timeout(8000),
  });
  if (!yanit.ok) throw new Error(`servis jetonu ${yanit.status}`);
  const { access_token, expires_in } = await yanit.json();
  eldeki = { jeton: access_token, biter: Date.now() + (expires_in - 300) * 1000 };
  return access_token;
}
