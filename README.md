# PLAYit Mobile

Flutter-based Android companion for the PLAYit Windows media player.

## Current mobile stack

- Flutter and Dart
- Material 3 interface
- Flutter Android application under `flutter/`
- Flutter CI: `.github/workflows/flutter-mobile.yml`

## Development

Install the stable Flutter SDK, then run:

```bash
cd flutter
flutter pub get
dart format --output=none --set-exit-if-changed lib test
flutter analyze --fatal-infos
flutter test
```

Generate the Android platform runner when preparing the Android build:

```bash
flutter create --platforms=android .
flutter build apk --release
```

## Migration status

The repository is now Flutter-only at the application/workflow level. The legacy Expo / React Native application, EAS configuration, Node package manifests and Expo Android workflows have been removed.

The Flutter app is currently a migration foundation. Media scanning, local database, playback, Connect pairing, Convert workflow, and phone-hotspot streaming still require implementation and real-device testing. Do not treat the current scaffold as a feature-complete release.

## Planned companion workflow

- Connect the Android phone and Windows PC to the same phone hotspot.
- Discover or manually enter the Windows companion address.
- Pair securely and control desktop playback.
- Stream media over the local network without requiring internet access.
