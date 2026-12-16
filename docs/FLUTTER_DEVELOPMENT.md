# PLAYit Mobile — Flutter development

The repository root is the Flutter project root. There is no nested Flutter application directory.

## Local setup

Install Flutter stable. Android Studio and the Android SDK are optional for lightweight Dart development.

Run these commands from the repository root:

```powershell
flutter pub get
dart format lib test
flutter analyze
flutter test
```

For local Android builds, install the Android SDK and run:

```powershell
flutter create --platforms=android .
flutter build apk --release
```

If the development machine has limited storage, use the GitHub Actions workflow. It creates the Android platform files on the hosted runner, builds the release APK, and uploads it as a workflow artifact.

## Migration status

- [x] Flutter package foundation
- [x] Initial Material 3 app shell and navigation destinations
- [x] Flutter project moved to repository root
- [x] Root-based Flutter CI and hosted Android APK build workflow
- [ ] Device media permissions, scanning and SQLite persistence
- [ ] Audio/video playback parity
- [ ] Favorites, history, playlists and settings
- [ ] Secure companion pairing
- [ ] Desktop-assisted media conversion
- [ ] Hotspot discovery, streaming and remote control
- [ ] Physical-device QA and release

The current app shell is a foundation only. It is not feature-complete. Media and companion features still require implementation and real-device testing.
