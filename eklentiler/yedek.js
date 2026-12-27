// Android, uygulamanın verisini kullanıcının Google Drive'ına yedekler. Fişlerin fotoğrafları bu yedeğe girmez:
// "yalnız telefonunda durur" sözü tutulur ve 25 MB'lık yedek sınırı dolup kayıtların yedeği durmaz.
const { withAndroidManifest, withDangerousMod, AndroidConfig } = require("expo/config-plugins");
const { mkdirSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

const HARIC = ["bekleyen/", "fotograflar/"].map((yol) => `<exclude domain="file" path="${yol}"/>`).join("");
const XML = '<?xml version="1.0" encoding="utf-8"?>\n';

module.exports = (config) => {
  config = withAndroidManifest(config, (c) => {
    const { $ } = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
    $["android:fullBackupContent"] = "@xml/yedek"; // Android 11 ve öncesi
    $["android:dataExtractionRules"] = "@xml/yedek_kurallari";
    return c;
  });
  return withDangerousMod(config, ["android", (c) => {
    const klasor = join(c.modRequest.platformProjectRoot, "app/src/main/res/xml");
    mkdirSync(klasor, { recursive: true });
    writeFileSync(join(klasor, "yedek.xml"), `${XML}<full-backup-content>${HARIC}</full-backup-content>\n`);
    // Kabloyla yeni telefona taşırken fotoğraflar da gider; yalnız buluttaki yedekten çıkarılır.
    writeFileSync(join(klasor, "yedek_kurallari.xml"), `${XML}<data-extraction-rules><cloud-backup>${HARIC}</cloud-backup></data-extraction-rules>\n`);
    return c;
  }]);
};
