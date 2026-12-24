# Finds the Android SDK and a JDK, and puts them on PATH. Sourced by build.sh and push.sh. ANDROID_HOME and JAVA_HOME win when set.
newest() { ls -d "$@" 2>/dev/null | sort -V | tail -1 || true; }
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [ -z "$sdk" ]; then for d in "$HOME/Android/Sdk" "$HOME/android-sdk" "$HOME/Android/sdk" /usr/lib/android-sdk /opt/android-sdk; do if [ -d "$d/build-tools" ]; then sdk="$d"; break; fi; done; fi
sdk="${sdk:-$HOME/Android/Sdk}"; export ANDROID_HOME="$sdk"
tools="$(newest "$sdk"/build-tools/*)"
[ -z "$tools" ] || PATH="$tools:$PATH"
if [ -z "${JAVA_HOME:-}" ] && ! command -v javac >/dev/null; then
  jc="$(newest "$HOME"/jdk/*/bin/javac "$HOME"/jdk/bin/javac "$HOME"/.jdks/*/bin/javac "$HOME"/.sdkman/candidates/java/current/bin/javac)"
  [ -n "$jc" ] || jc="$(newest /usr/lib/jvm/*/bin/javac)"
  [ -z "$jc" ] || JAVA_HOME="${jc%/bin/javac}"
fi
[ -z "${JAVA_HOME:-}" ] || { export JAVA_HOME; PATH="$JAVA_HOME/bin:$PATH"; }
PATH="$PATH:$sdk/platform-tools"
