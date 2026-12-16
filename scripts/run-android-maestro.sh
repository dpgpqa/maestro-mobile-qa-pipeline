#!/usr/bin/env bash
set -uo pipefail

adb shell settings put global anr_show_background 0 || true
adb shell am force-stop com.google.android.apps.nexuslauncher || true
adb install -r apps/android.wdio.native.app.v2.2.0.apk
mkdir -p reports/android/videos
export PATH="$PATH:$HOME/.maestro/bin"

FAIL=0
for FLOW in flows/smoke/*.yaml flows/regression/*.yaml flows/e2e/*.yaml; do
  NAME=$(basename "$FLOW" .yaml)
  echo "=== Running & recording Android flow: $NAME ==="
  adb shell screenrecord --bit-rate 2000000 --time-limit 180 "/sdcard/${NAME}.mp4" &
  REC_PID=$!
  if ! MAESTRO_CLI_NO_ANALYTICS=1 maestro test --format junit --output "reports/android/junit-${NAME}.xml" -e APP_ID=com.wdiodemoapp "$FLOW"; then
    FAIL=1
  fi
  adb shell pkill -SIGINT screenrecord || true
  wait "$REC_PID" 2>/dev/null || true
  sleep 2
  adb pull "/sdcard/${NAME}.mp4" "reports/android/videos/${NAME}.mp4" || true
  adb shell rm -f "/sdcard/${NAME}.mp4" || true
done

exit "$FAIL"
