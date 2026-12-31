// Telefon ve Firebase parçalarının yerine geçen taklitler; hesap ve fiş okuma akışları Node'da denenir.
// Testler lib içindeki gerçek kodu çalıştırır, yalnız aşağıdaki modüller değişir.
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

process.env.EXPO_PUBLIC_API_URL = "http://sunucu.test";

/** Testin okuyup değiştirdiği ortak durum. */
export const t = (globalThis.taklit = {
  depo: new Map(), depoBozuk: false,
  bekleyen: new Map(), // klasördeki dosyalar: kimlik -> uzantı
  auth: { currentUser: null, authStateReady: async () => {} },
  oturumDegisti: null,
  isimsizAcilan: 0,
  belgeler: new Map(),
  eslesen: [], // eşitlemesi başlayan hesaplar
});
/** Firebase'in oturum değişikliğini bildirmesi. */
export const oturum = (user) => { t.auth.currentUser = user; t.oturumDegisti?.(user); };
export const kisi = (uid, google = false) => ({ uid, providerData: google ? [{ providerId: "google.com" }] : [], getIdToken: async () => `jeton-${uid}` });

const MODULLER = {
  "@react-native-async-storage/async-storage": `const t = globalThis.taklit;
    const oku = async (k) => { if (t.depoBozuk) throw new Error("okunamadı"); return t.depo.get(k) ?? null; };
    export default { getItem: oku, setItem: async (k, v) => { t.depo.set(k, v); }, removeItem: async (k) => { t.depo.delete(k); }, getAllKeys: async () => [...t.depo.keys()],
      multiGet: async (l) => Promise.all(l.map(async (k) => [k, await oku(k)])), multiSet: async (l) => { l.forEach(([k, v]) => t.depo.set(k, v)); }, multiRemove: async (l) => { l.forEach((k) => t.depo.delete(k)); } };`,
  "firebase/auth": `const t = globalThis.taklit;
    export const onAuthStateChanged = (_a, is) => { t.oturumDegisti = is; return () => { t.oturumDegisti = null; }; };
    export const signInAnonymously = async () => { const user = { uid: "isimsiz" + ++t.isimsizAcilan, providerData: [] }; t.auth.currentUser = user; t.oturumDegisti?.(user); return { user }; };
    export const deleteUser = async () => { t.auth.currentUser = null; t.oturumDegisti?.(null); };
    export const signOut = deleteUser;`,
  "firebase/firestore": `const t = globalThis.taklit;
    let sira = 0;
    export const collection = (_db, ad) => ({ ad });
    export const doc = (a, ...yol) => ({ yol: yol.length ? yol.join("/") : a.ad + "/", id: yol.at(-1) ?? "yeni" + ++sira });
    export const getDocFromServer = async (d) => ({ exists: () => t.belgeler.has(d.yol), data: () => t.belgeler.get(d.yol) });
    export const setDoc = async (d, v) => { t.belgeler.set(d.yol, { ...t.belgeler.get(d.yol), ...v }); };
    export const onSnapshot = () => () => {};
    export const serverTimestamp = () => 0;
    export const waitForPendingWrites = async () => {};
    export const deleteField = () => null;
    export class FieldPath {}`,
  "lib/veri/firebase.ts": `const t = globalThis.taklit;
    export const auth = t.auth; export const db = {}; export const eskiBaglanti = () => ({ auth: t.auth, db });`,
  "lib/veri/esitle.ts": `export const esitle = ({ uid }) => { globalThis.taklit.eslesen.push(uid); return { gonder() {}, durdur() {} }; };`,
  "lib/veri/silme.ts": `export const bekle = (x) => x; export const bulutuSil = async () => {};`,
  "lib/fis/dosya.ts": `const { bekleyen } = globalThis.taklit;
    const id = (f) => /([^/]+)[.]/.exec(f.uri)[1];
    export const bekleyenDosyalar = () => [...bekleyen].map(([id, uzanti]) => ({ id, foto: { uri: "file:///" + id + uzanti } }));
    export const bekleyenleriTemizle = (idler) => { for (const k of [...bekleyen.keys()]) if (!idler.has(k)) bekleyen.delete(k); };
    export const fotografiAl = async (id) => { bekleyen.set(id, ".jpg"); return { uri: "file:///" + id + ".jpg" }; };
    export const pdfAl = fotografiAl;
    export const fotoVar = (f) => bekleyen.has(id(f));
    export const fotoSil = (f) => { bekleyen.delete(id(f)); };
    export const base64Oku = async (f) => "/9j/" + id(f);
    export const fotoSakla = () => {}; export const saklananFoto = () => null;
    export const saklananlariTemizle = () => {}; export const saklananlariTasi = () => {};`,
};

const KOK = new URL("../../", import.meta.url).href;
registerHooks({
  resolve(ad, baglam, sonraki) {
    if (MODULLER[ad]) return { url: `taklit:${ad}`, shortCircuit: true };
    // Uygulamada uzantı yazılmaz; Node ister.
    if (/^\.\.?\//.test(ad) && baglam.parentURL?.startsWith("file:")) {
      const yol = new URL(ad.endsWith(".ts") ? ad : `${ad}.ts`, baglam.parentURL).href;
      const dosya = yol.startsWith(KOK) ? yol.slice(KOK.length) : "";
      if (MODULLER[dosya]) return { url: `taklit:${dosya}`, shortCircuit: true };
      if (existsSync(fileURLToPath(yol))) return sonraki(yol, baglam);
    }
    return sonraki(ad, baglam);
  },
  load: (url, baglam, sonraki) => (url.startsWith("taklit:") ? { format: "module", source: MODULLER[url.slice(7)], shortCircuit: true } : sonraki(url, baglam)),
});
