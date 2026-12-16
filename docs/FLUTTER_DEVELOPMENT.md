# PLAYit Mobile — Flutter

This directory contains the new Flutter implementation. The Expo application at the repository root is intentionally preserved during migration.

## Local setup

Install Flutter stable, then run:

```powershell
cd flutter
flutter pub get
dart format lib
flutter analyze
flutter test
flutter run
```

Generate the Android platform runner in this directory with Flutter tooling if it is not present yet:

```powershell
flutter create --platforms=android .
```

## Migration status

- [x] Flutter package foundation
- [x] Initial Material 3 app shell and navigation destinations
- [ ] Android native runner and CI validation
- [ ] Device media permissions, scanning and SQLite persistence
- [ ] Audio/video playback parity
- [ ] Favorites, history, playlists and settings
- [ ] Secure companion pairing
- [ ] Desktop-assisted media conversion
- [ ] Hotspot discovery, streaming and remote control
- [ ] Physical-device QA and release

The current app shell is a foundation only. It is not yet a replacement for the Expo app and does not claim that media features are implemented.
