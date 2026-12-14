# Playit Mobile

Android-first companion app for Playit Media Player.

## Stack
- Expo SDK 54 + React Native + TypeScript
- Expo Router
- SQLite local database for the scanned media index
- Expo MediaLibrary for Android audio/video discovery
- expo-audio for audio playback
- expo-video for video playback and optional picture-in-picture
- Zustand foundation for shared app state

## Run locally
1. Install Node.js LTS (Node 20.19+ recommended for this Expo SDK).
2. Run `npm install`.
3. Run `npx expo install --check` and resolve any reported package mismatch.
4. Run `npx expo start` for the JavaScript development server.
5. Build and run the native Android app with `npx expo run:android`.

## Implemented
- Android audio/video media-library permission configuration.
- Paginated device scan and SQLite media index.
- Library screen with All / Music / Videos / Favorites / Recently played filters.
- Persistent favorites stored in SQLite.
- Playback history recorded in SQLite, with most recently played items shown first.
- Playback queue built from the active library filter, with previous/next track controls.
- Tap a scanned item to open the player.
- Audio playback with play/pause, seek back/forward 10 seconds, and progress.
- Video playback with play/pause, seek back/forward 10 seconds, progress, and fullscreen support.
- Audio background playback and video picture-in-picture config.

## Validation notes
Native playback requires a development build after native dependencies or config plugins change. Build and test on a physical Android device. The GitHub source has not been compiled or device-tested by the remote repository connector.

## Current companion capabilities

- QR pairing with a random 256-bit secret and AES-256-GCM encrypted requests/responses.
- Remote play/pause, previous/next, stop, seek forward/backward, and volume adjustment.
- Desktop-assisted conversion: select an audio/video file on Android, choose an output format and codec, monitor Windows FFmpeg progress, and save the converted result to Android media storage when permission is granted (with a private app copy retained).
- Initial conversion transfer limits: 36 MB input and output.

## Build and QA

After pulling changes that add native dependencies, rebuild the Android development app:

```bash
npm install
npx expo install --check
npm run typecheck
npx expo run:android
```

Run the Windows desktop app with `flutter pub get`, `flutter analyze`, and `flutter test`. Then test the companion on two devices connected to the same trusted private Wi-Fi. These features are source-complete in the branch but still require local builds and device-to-device validation before release.

## Windows companion pairing
- Scan the temporary QR shown in Playit Windows while both devices are on the same trusted Wi-Fi.
- The QR contains a random 256-bit key. Pairing and all subsequent commands/status payloads are encrypted with AES-256-GCM.
- The key and revocable desktop token are stored using Android SecureStore.
- The LAN IP and traffic timing remain visible; the HTTP endpoint does not authenticate the desktop. Use trusted private Wi-Fi only and never expose the desktop port to the internet.
- Rebuild the Android native app after pulling because camera, SecureStore, and cryptography dependencies are runtime/native dependencies.