# Puts the newest Android build tools on PATH. Sourced by build.sh and push.sh.
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
tools="$(ls -d "$sdk"/build-tools/* 2>/dev/null | sort -V | tail -1 || true)"
[ -z "$tools" ] || PATH="$tools:$PATH"
[ -z "${JAVA_HOME:-}" ] || PATH="$JAVA_HOME/bin:$PATH"
PATH="$PATH:$sdk/platform-tools"
