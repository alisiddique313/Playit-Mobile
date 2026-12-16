# Playit Companion Release QA

Run this checklist after pulling the combined companion milestone into both projects. Do not publish a release until the Android and Windows checks pass.

## Build checks

### Windows
```powershell
git checkout main
git pull origin main
flutter pub get
flutter analyze
flutter test
flutter build windows --release
```

### Android
```powershell
git checkout main
git pull origin main
cd flutter
flutter pub get
dart format --output=none --set-exit-if-changed lib test
flutter analyze --fatal-infos
flutter test
flutter build apk --release
```

## Device-to-device checks

- Pair by scanning a fresh Windows QR code on the same trusted Wi-Fi.
- Verify play, pause, toggle, previous, next, and stop.
- Verify seek backward/forward and volume down/up.
- Confirm the mobile status screen refreshes title, playback state, position, duration, and volume.
- Disconnect from Android and confirm the Windows session revokes the token.
- Stop the Windows companion server and confirm the phone can no longer issue commands.
- Start a conversion from Android for a small audio file and a small video file.
- Verify progress updates, successful result retrieval, and saved output in Playit Mobile private storage.
- Cancel a running conversion and confirm its state becomes cancelled.
- Test unsupported file types, Wi-Fi interruption, desktop shutdown, and conversion failures.
- Confirm files above the current 36 MB input/output limit are rejected with a readable error.

## Security and release notes

- Pair only on a trusted private Wi-Fi network.
- Never expose or port-forward the companion HTTP port to the internet.
- AES-256-GCM protects payload confidentiality and integrity, but the HTTP endpoint does not authenticate the desktop server and the LAN IP/timing remain visible.
- The current file-transfer flow buffers encrypted payloads in memory. Keep the 36 MB file limit until streaming transfer and memory profiling are implemented.
- Do not describe this prototype as independently security-audited or production-hardened.
