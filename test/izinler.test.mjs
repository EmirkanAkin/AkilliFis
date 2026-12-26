// Bir eklentide "cameraPermission: false" yazmak izni bütün uygulamadan siler; APK'ya girecek listeyi denetler.
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { test } from "node:test";

test("APK kamera iznini ister, gereksiz izinleri istemez", () => {
  const cikti = execSync("npx expo config --type introspect --json", { encoding: "utf8", maxBuffer: 1 << 26 });
  const izinler = JSON.parse(cikti)._internal.modResults.android.manifest.manifest["uses-permission"].map((i) => i.$);
  const istenen = izinler.filter((i) => i["tools:node"] !== "remove").map((i) => i["android:name"].replace("android.permission.", ""));
  assert.ok(istenen.includes("CAMERA"));
  assert.ok(istenen.includes("INTERNET"));
  assert.ok(!istenen.includes("RECORD_AUDIO"));
  assert.ok(!istenen.includes("SYSTEM_ALERT_WINDOW"));
});
