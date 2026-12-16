# PLAYit Mobile

Flutter-based Android companion for the PLAYit Windows media player.

## Project structure

This repository root is the Flutter project root. Open this folder directly in VS Code or Android Studio. The main Flutter files are:

- `pubspec.yaml` — Flutter package and dependencies
- `lib/main.dart` — application entry point
- `test/` — widget and unit tests
- `assets/` — shared app assets
- `.github/workflows/flutter-mobile.yml` — cloud validation and Android APK build

## Local development (lightweight setup)

Install the Flutter stable SDK. Android Studio and the Android SDK are **not required** for editing the UI, resolving Dart dependencies, formatting, analyzing, or running tests.

From the repository root:

```powershell
flutter pub get
dart format --output=none --set-exit-if-changed lib test
flutter analyze --fatal-infos
flutter test
```

To run or build Android locally, an Android SDK is required. If your laptop has limited storage, use the GitHub Actions workflow instead; it generates the Android runner and builds the APK on a hosted runner.

## Migration status

The repository is Flutter-only at the application/workflow level. The legacy Expo / React Native application, EAS configuration, Node package manifests and Expo Android workflows have been removed.

The Flutter app is currently a migration foundation. Media scanning, local database, playback, Connect pairing, Convert workflow, and phone-hotspot streaming still require implementation and real-device testing. Do not treat the current scaffold as a feature-complete release.

## Planned companion workflow

- Connect the Android phone and Windows PC to the same phone hotspot.
- Discover or manually enter the Windows companion address.
- Pair securely and control desktop playback.
- Stream media over the local network without requiring internet access.
