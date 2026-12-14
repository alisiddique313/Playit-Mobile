# Playit Mobile

Android-first companion app for Playit Media Player.

## Stack
- Expo + React Native + TypeScript
- Expo Router
- SQLite (local library persistence foundation)
- Zustand (state management foundation)
- expo-video / expo-audio

## Run locally
1. Install Node.js LTS.
2. Run `npm install`.
3. Run `npx expo start`.
4. Use an Android emulator or Expo Go to preview the current UI.

> This repository currently contains the initial app foundation. Media scanning/playback, authenticated desktop pairing, remote controls, and conversion workflows are not implemented yet. Native media features will require a development build and device testing.

## Planned milestones
1. App foundation and navigation.
2. Android media permissions, scanning, and local database.
3. Audio/video playback, queues, playlists, favorites, and history.
4. Secure Windows desktop pairing and remote controls.
5. Desktop-assisted media conversion.
6. Android device testing and release APK.
