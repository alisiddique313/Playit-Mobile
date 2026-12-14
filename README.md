# Playit Mobile

Android-first companion app for Playit Media Player.

## Stack
- Expo SDK 54 + React Native + TypeScript
- Expo Router
- SQLite local database for the scanned media index
- Expo MediaLibrary for Android audio/video discovery
- Zustand foundation for shared app state
- expo-video / expo-audio for the upcoming playback milestone

## Run locally
1. Install Node.js LTS (Node 20.19+ recommended for this Expo SDK).
2. Run `npm install`.
3. Run `npx expo install --check` and resolve any reported package mismatch.
4. Run `npx expo start`.
5. For native media access, create and run a development build on an Android device.

## Current milestone
- Android audio/video media-library permission configuration.
- Device scan with paginated media discovery.
- Local SQLite index for discovered media.
- Library screen with All / Music / Videos filters and scan status.

> The scan requires a native development build after adding expo-media-library. Expo Go may not contain the required native module version. The media rows are indexed, but tapping a row does not start playback yet.

## Planned milestones
1. App foundation and navigation.
2. Android media permissions, scanning, and local database. (Implemented in source; device validation pending)
3. Audio/video playback, queues, playlists, favorites, and history.
4. Secure Windows desktop pairing and remote controls.
5. Desktop-assisted media conversion.
6. Android device testing and release APK.
