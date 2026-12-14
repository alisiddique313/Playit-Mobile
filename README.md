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

## Planned milestones
1. App foundation and navigation. (Complete)
2. Android media permissions, scanning, and local database. (Source complete; user device tested)
3. Local audio/video playback. (Source added; device testing pending)
4. Playlists and advanced queue controls.
5. Secure Windows desktop pairing and remote controls. (LAN prototype added; security/build validation pending)
6. Desktop-assisted media conversion.
7. Android release build and QA.


## Windows companion pairing prototype
- Scan the one-time QR code shown in Playit Windows while both devices are on the same trusted private Wi-Fi network.
- Android stores the returned access token using Expo SecureStore.
- Remote controls include play/pause, previous/next, and stop; playback status refreshes periodically.
- Disconnect revokes the token on the desktop when reachable.
- The current transport is local HTTP and is not safe against traffic interception on an untrusted network. Do not expose the desktop port to the internet; TLS with certificate pinning is a required hardening step before public release.
- Run `npx expo install --check` after pulling, then rebuild the native Android app because camera and secure-store native modules were added.
