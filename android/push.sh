#!/usr/bin/env bash
# Builds the app, installs it on the S26 Ultra and opens it. `make push` runs this.
#   SERIAL=...      a device by its name in `adb devices`, instead of looking for the phone
#   APK=file.apk    install this file instead of building
#   FRESH=1         remove a copy signed with another key first (this clears what the app has stored)
#   ADB=...         the adb to use
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; . "$here/tools.sh"
app=com.goldstarti.wmstudio; model="${MODEL:-SM-S948}"; seen=""
stop() { printf '%s\n' "$@" >&2; exit 1; }
prop() { "$adb" -s "$1" shell getprop "$2" </dev/null 2>/dev/null | tr -d '\r\n'; }

# Sets `phone` when exactly one S26 Ultra is connected through $adb. Wireless debugging can list one phone twice, so phones are told apart by serial number.
find_phone() {
  local id state no first="" n=0; phone=""
  while IFS=$'\t' read -r id state; do
    [ -n "$state" ] || continue
    if [ "$state" != device ]; then seen+="  $id  $state"$'\n'; continue; fi
    if [ -n "${SERIAL:-}" ]; then [ "$id" != "$SERIAL" ] || { phone="$id"; n=1; break; }; continue; fi
    local m; m="$(prop "$id" ro.product.model)"; seen+="  $id  $m"$'\n'
    [[ "$m" == "$model"* ]] || continue
    no="$(prop "$id" ro.serialno)"
    if [ -z "$phone" ]; then phone="$id"; first="$no"; n=1; elif [ "$no" != "$first" ]; then n=2; fi
  done < <("$adb" devices 2>/dev/null | tr -d '\r' | tail -n +2)
  [ "$n" -lt 2 ] || stop "More than one S26 Ultra is connected. Choose one with make push SERIAL=..." "$seen"
  [ -n "$phone" ]
}

# In WSL the phone may be connected to Windows' adb and not to the one inside Linux.
phone=""; found=""
for adb in ${ADB:-adb adb.exe}; do
  command -v "$adb" >/dev/null || continue
  found=1; if find_phone; then break; fi
done
[ -n "$found" ] || stop "adb isn't installed, or isn't on PATH."
[ -n "$phone" ] || stop "No S26 Ultra is connected. Connect it with: adb connect <address shown under Wireless debugging>" "${seen:+Connected now:
$seen}"

if [ -n "${APK:-}" ]; then
  [ -f "$APK" ] || stop "There is no file at $APK."
  # Signed with this computer's key where it can be, so a later build installs over it.
  if [ -z "${NO_SIGN:-}" ] && command -v apksigner >/dev/null && command -v zipalign >/dev/null && command -v keytool >/dev/null; then mkdir -p "$here/build"; bash "$here/sign.sh" "$APK" "$here/build/signed.apk"; APK="$here/build/signed.apk"; fi
else
  bash "$here/build.sh"; APK="$here/build/wm-keyboard-studio.apk"
fi

file="$APK"; case "$adb" in *.exe) file="$(wslpath -w "$APK")";; esac
echo "Installing on $phone"
install() { said="$("$adb" -s "$phone" install -r "$file" </dev/null 2>&1)" && [[ "$said" == *Success* ]]; }
if ! install; then
  [[ "$said" == *UPDATE_INCOMPATIBLE* ]] || stop "$said"
  [ -n "${FRESH:-}" ] || stop "The copy on the phone was signed with another key, so this one can't go over it." "Send any unsent changes to the keyboard first, then run make push FRESH=1. That removes the old copy and what it has stored."
  "$adb" -s "$phone" uninstall "$app" </dev/null >/dev/null; install || stop "$said"
fi
"$adb" -s "$phone" shell am start -n "$app/.MainActivity" </dev/null >/dev/null
sleep "${WAIT:-3}"
if [ -z "$("$adb" -s "$phone" shell pidof "$app" </dev/null 2>/dev/null | tr -d '\r\n')" ]; then stop "It installed, but closed as soon as it opened:" "$("$adb" -s "$phone" logcat -b crash -d -t 60 </dev/null 2>&1)"; fi
echo "WM Keyboard Studio is open on the phone."
