#!/usr/bin/env bash
# sign.sh in.apk out.apk: lines the APK up and signs it with this computer's own key.
# The key is made on first use and kept outside the repository, because anyone holding it could sign an app that installs over yours. Keep it: a build signed with another key can't update the installed one.
set -euo pipefail
key="${STUDIO_KEYSTORE:-$HOME/.config/wm-keyboard-studio/signing.keystore}"
if [ ! -f "$key" ]; then
  mkdir -p "$(dirname "$key")"
  (umask 077; head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n' > "$key.pass"
  keytool -genkeypair -keystore "$key" -storepass:file "$key.pass" -alias studio -dname "CN=WM Keyboard Studio" -keyalg RSA -keysize 2048 -validity 10000 2>/dev/null)
  echo "Made a signing key at $key. Keep it private and back it up." >&2
fi
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
zipalign -f 4 "$1" "$tmp/aligned.apk"
apksigner sign --ks "$key" --ks-pass "file:$key.pass" --min-sdk-version 30 --v4-signing-enabled false --out "$2" "$tmp/aligned.apk"
