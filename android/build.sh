#!/usr/bin/env bash
# Builds build/wm-keyboard-studio.apk without Gradle. Needs `npm ci` run once in the repository, a JDK, and an Android SDK with build tools and a platform (API 30 or newer) at $ANDROID_HOME or ~/Android/Sdk.
# ANDROID_JAR and RES_JAR name other android.jar files, for compiling and for resources.
set -euo pipefail
cd "$(dirname "$0")"; . ./tools.sh
jar="${ANDROID_JAR:-$(ls -d "$sdk"/platforms/android-3[0-9]*/android.jar 2>/dev/null | sort -V | tail -1 || true)}"; missing=""
[ -f "$jar" ] || missing+="  an Android platform, API 30 or newer (looked in $sdk; set ANDROID_HOME if the SDK is elsewhere)"$'\n'
for t in node npm javac jar keytool aapt2 zipalign apksigner; do command -v "$t" >/dev/null || missing+="  $t"$'\n'; done
command -v d8 >/dev/null || command -v dalvik-exchange >/dev/null || missing+="  d8"$'\n'
[ -d ../node_modules/vite ] || missing+="  the web packages (run npm ci in $(cd .. && pwd))"$'\n'
[ -z "$missing" ] || { printf 'Not built. Missing:\n%sTo install a ready-made file instead: make push APK=/path/to/wm-keyboard-studio.apk\n' "$missing" >&2; exit 1; }

out=build; rm -rf "$out"; mkdir -p "$out/classes" "$out/assets"
(cd web && npm run -s build); cp web/dist/index.html "$out/assets/"
javac -nowarn -Xlint:-options -source 8 -target 8 -cp "$jar" -d "$out/classes" $(find src -name '*.java')
aapt2 compile --dir res -o "$out/res.zip"
aapt2 link --manifest AndroidManifest.xml -A "$out/assets" -I "${RES_JAR:-$jar}" -o "$out/raw.apk" "$out/res.zip"
if command -v d8 >/dev/null; then d8 --min-api 30 --lib "$jar" --output "$out" $(find "$out/classes" -name '*.class'); else dalvik-exchange --dex --min-sdk-version=28 --output="$out/classes.dex" "$out/classes"; fi
jar uf0M "$out/raw.apk" -C "$out" classes.dex
bash ./sign.sh "$out/raw.apk" "$out/wm-keyboard-studio.apk"
echo "Built $(pwd)/$out/wm-keyboard-studio.apk"
