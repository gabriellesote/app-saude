#!/usr/bin/env bash
# /home/user/app-saude/tools/build.sh
# Gera o APK assinado sem Gradle: aapt -> javac -> dx -> zipalign -> apksigner.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
AJ=/usr/lib/android-sdk/platforms/android-23/android.jar
KS=${KEYSTORE:-/mnt/project-files/app-saude/assinatura/jabu-release.jks}
KSPASS_FILE=${KEYSTORE_PASS_FILE:-/mnt/project-files/app-saude/assinatura/senha.txt}
OUT=${OUT:-$ROOT/build/jabu-saude.apk}
B="$ROOT/build"
rm -rf "$B/gen" "$B/obj" "$B/dex" "$B/tmp"
mkdir -p "$B/gen" "$B/obj" "$B/dex" "$B/tmp"

aapt package -f -m -J "$B/gen" -M "$ROOT/AndroidManifest.xml" -S "$ROOT/res" -I "$AJ"
javac -nowarn -Xlint:-options --release 8 -encoding UTF-8 -classpath "$AJ" -d "$B/obj" \
  $(find "$B/gen" "$ROOT/src" -name '*.java')
dalvik-exchange --dex --min-sdk-version=23 --output="$B/dex/classes.dex" "$B/obj"
aapt package -f -M "$ROOT/AndroidManifest.xml" -S "$ROOT/res" -A "$ROOT/assets" -I "$AJ" \
  -0 woff2 -F "$B/tmp/unsigned.apk"
( cd "$B/dex" && aapt add "$B/tmp/unsigned.apk" classes.dex >/dev/null )
zipalign -f -p 4 "$B/tmp/unsigned.apk" "$B/tmp/aligned.apk"
KSPASS="$(cat "$KSPASS_FILE")" apksigner sign --ks "$KS" --ks-key-alias jabu --ks-pass env:KSPASS --key-pass env:KSPASS \
  --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true \
  --out "$OUT" "$B/tmp/aligned.apk"
apksigner verify --print-certs "$OUT" | grep -i 'SHA-256' | head -1
ls -la "$OUT"
