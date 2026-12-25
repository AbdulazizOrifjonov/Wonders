#!/bin/bash
# Starts a phone of the given Android version, installs the app and films how it opens.
API=$1; mkdir -p shots; export PATH=$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin ANDROID_AVD_HOME=$HOME/.android/avd; mkdir -p "$ANDROID_AVD_HOME"
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules >/dev/null; sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm; sleep 1
IMG="system-images;android-$API;google_apis;x86_64"; (yes 2>/dev/null | sdkmanager --install "$IMG" emulator platform-tools 2>&1) | tail -1; echo no | avdmanager create avd -n t -k "$IMG" -d pixel_6 --force 2>&1 | tail -1
emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -gpu swiftshader_indirect -memory 4096 -cores 4 >shots/emu.log 2>&1 & EMU=$!
up=; for i in $(seq 80); do kill -0 $EMU 2>/dev/null || { echo "EMULYATOR O'CHDI"; tail -30 shots/emu.log; exit 1; }; [ "$(timeout 5 adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && { up=1; break; }; sleep 3; done
[ -z "$up" ] && { echo "YONMADI"; tail -30 shots/emu.log; exit 1; }; echo "yondi: $SECONDS s"; sleep 12
adb() { timeout 60 "$ANDROID_HOME/platform-tools/adb" "$@"; }
adb shell settings put secure immersive_mode_confirmations confirmed; adb shell input keyevent 82; adb logcat -c
shot() { adb exec-out screencap -p > shots/$1.png; echo "$SECONDS s: $1 $(stat -c %s shots/$1.png)"; }
film() { adb shell screenrecord --size 540x1200 --bit-rate 6000000 --time-limit $2 /sdcard/$1.mp4 & local r=$!; sleep 1.5; adb shell am start -W -n uz.wonders.app/.MainActivity | grep -E "Status|TotalTime"; wait $r; sleep 1; adb pull /sdcard/$1.mp4 shots/$1.mp4 | tail -1; }
sum() { echo "yiqilish: $(adb logcat -d | grep -c 'FATAL EXCEPTION') $1"; adb logcat -d | grep -A12 'FATAL EXCEPTION' | head -30; }
stop() { adb shell input keyevent 3; adb shell am force-stop uz.wonders.app; sleep 2; }
drawn() { adb logcat -c; adb shell am start -n uz.wonders.app/.MainActivity >/dev/null; for i in $(seq 40); do sleep 1; l=$(adb logcat -d | grep -m1 -oE "Fully drawn uz.wonders.*") && break; done; echo "$1: ${l:-ochilmadi} $(adb logcat -d | grep -oE 'Displayed uz.wonders.*' | head -1)"; stop; }
adb install Wonders.apk | tail -1; adb shell dumpsys package uz.wonders.app | grep -m1 versionName
film 02-birinchi 9; sum birinchi; for i in $(seq 15); do adb logcat -d | grep -q "Fully drawn" && break; sleep 1; done; adb logcat -d | grep -oE "(Fully drawn|Displayed) uz.wonders.*"; shot 03-keyin; stop
film 04-ikkinchi 9; sum ikkinchi; stop
for i in 1 2 3; do adb shell settings put global animator_duration_scale 1; drawn harakatli; adb shell settings put global animator_duration_scale 0; drawn harakatsiz; done; adb shell settings put global animator_duration_scale 1
for w in 0.2 0.6 1.0 1.6; do adb shell am start -n uz.wonders.app/.MainActivity >/dev/null; sleep $w; adb shell input keyevent 4; sleep 1.5; adb shell am start -n uz.wonders.app/.MainActivity >/dev/null; sleep $w; adb shell input keyevent 3; sleep 1; adb shell am force-stop uz.wonders.app; done; sum shoshqaloq
film 05-uchinchi 9; sum uchinchi; stop
adb shell am start -a android.intent.action.VIEW -d "https://wonders-sigma.vercel.app/install" -n uz.wonders.app/.MainActivity >/dev/null; sleep 0.4; adb shell am start -a android.intent.action.VIEW -d "https://wonders-sigma.vercel.app/tutor" -n uz.wonders.app/.MainActivity >/dev/null; sleep 14; shot 06-havola; sum havola
adb shell svc wifi disable; adb shell svc data disable; adb shell pm clear uz.wonders.app; sleep 2; adb shell am start -n uz.wonders.app/.MainActivity >/dev/null; sleep 9; shot 07-internetsiz; adb shell input keyevent 4; sleep 1; adb shell am start -n uz.wonders.app/.MainActivity >/dev/null; sleep 2; shot 08-qaytib; sum internetsiz
adb logcat -d | grep -E "AndroidRuntime|FATAL|uz.wonders|chromium" | tail -80 > shots/log.txt; kill $EMU
