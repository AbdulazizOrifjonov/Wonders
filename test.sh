#!/bin/bash
# Starts a phone of the given Android version and tries how the app renews itself and takes pictures.
API=$1; mkdir -p shots; export PATH=$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin ANDROID_AVD_HOME=$HOME/.android/avd; mkdir -p "$ANDROID_AVD_HOME"
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules >/dev/null; sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm; sleep 1
IMG="system-images;android-$API;google_apis;x86_64"; (yes 2>/dev/null | sdkmanager --install "$IMG" emulator platform-tools 2>&1) | tail -1; echo no | avdmanager create avd -n t -k "$IMG" -d pixel_6 --force 2>&1 | tail -1
emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -gpu swiftshader_indirect -memory 6144 -cores 4 >shots/emu.log 2>&1 & EMU=$!
up=; for i in $(seq 80); do kill -0 $EMU 2>/dev/null || { echo "EMULYATOR O'CHDI"; tail -30 shots/emu.log; exit 1; }; [ "$(timeout 5 adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && { up=1; break; }; sleep 3; done
[ -z "$up" ] && { echo "YONMADI"; exit 1; }; echo "yondi: $SECONDS s"; sleep 15
for k in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global $k 0; done; adb shell settings put secure immersive_mode_confirmations confirmed; adb shell input keyevent 82; adb logcat -c
timeout 600 node ${SCRIPT:-live.mjs} $API; adb logcat -d | grep -E "AndroidRuntime|FATAL|uz.wonders|PackageInst|chromium" | tail -150 > shots/log.txt; echo "yiqilish: $(adb logcat -d | grep -c 'FATAL EXCEPTION')"; adb logcat -d | grep -A12 'FATAL EXCEPTION' | head -30; kill $EMU
