# PLAYit Flutter Mobile Migration

## Goal

Migrate the existing PLAYit Android app from Expo / React Native to Flutter while preserving its current feature set, then add reliable local-network casting and remote control with PLAYit Windows. The Expo application remains intact until the Flutter build passes feature-parity and device testing.

## Repositories

- Android source: https://github.com/alisiddique313/Playit-Mobile
- Existing Windows Flutter app: https://github.com/alisiddique313/playit-media-player

## Migration rules

1. Work on `feat/flutter-mobile-migration`; do not rewrite or delete the Expo app on `main`.
2. Use the Windows Flutter app as a reference for architecture and playback, but verify every plugin on Android before reuse.
3. Preserve local media and user data where practical. Plan a safe migration/export path for SQLite data; never silently wipe the Expo database.
4. Keep dependencies free/open-source where possible and avoid paid services.
5. Deliver work in reviewable commits and PRs. Do not merge without the user's approval.
6. Do not call a feature complete until it has a real implementation and a test on target devices.

## Existing mobile feature inventory to preserve

- Video and music libraries, device media permission flows, scanning, manual refresh, search, sorting, grid/list presentation.
- Local SQLite media index, scan state, favorites, playback history, and removal of media records.
- Audio/video player, playback queue, Android Back behavior, seeking and 10-second skip controls.
- Settings and theme preferences (Dark, Light, AMOLED where currently supported).
- Companion / Connect screen and its existing pairing and cryptographic protocol.
- Media conversion screen and its current supported conversion workflow.
- Existing app identity, package ID, icon, and release/version conventions.

The Connect and Convert screens are part of the existing app and must not be dropped during migration. Audit their complete implementations before porting.

## Target architecture

- Flutter + Dart, Material 3 with a custom PLAYit design system.
- Feature-first structure: app, core, shared, features/library, features/player, features/music, features/favorites, features/history, features/connect, features/convert, features/settings.
- Riverpod for state management, following the established Windows project where appropriate.
- SQLite for local persistence, with a versioned schema and migration tests.
- A media playback layer selected after Android/Windows compatibility checks. Reuse media_kit only if its Android and Windows support meets the app's requirements; otherwise use a compatible cross-platform player abstraction.
- Platform-specific adapters for Android media permissions/scanning/deletion and Windows desktop integration.

## Hotspot casting design

- User enables the phone hotspot and connects the Windows PC to it; no internet or external server is required.
- Discover the paired Windows PLAYit device on the local network, with manual IP/port entry as a fallback if Android hotspot discovery is restricted.
- Pair securely and authenticate every control/stream session.
- Use a local HTTP media stream (or another tested transport) for video/audio data and WebSocket for playback commands and state updates.
- Support Play/Pause, seek, +/-10 seconds, volume, previous/next, disconnect, reconnect, and clear connection status.
- Never assume every Android hotspot permits peer-to-peer traffic; test actual Android devices and document supported behavior.
- Keep pairing secrets in secure platform storage. Do not expose the stream to the public internet.

## Delivery phases

### Phase 0 — Audit and foundation
- Inventory all mobile screens, player behavior, database schema, permissions, Connect protocol, Convert workflow, and Windows player architecture.
- Confirm Android and Windows plugin compatibility.
- Add Flutter project foundation and CI checks without touching the Expo app.

### Phase 1 — Flutter app shell and UI
- Build navigation, responsive PLAYit design system, app theme, settings, and Android app identity.
- Add placeholder-free screens backed by real state for library, music, favorites, history, Connect, Convert, and settings.

### Phase 2 — Media library and persistence
- Implement Android permissions, device scan, thumbnails/metadata, search, sort, refresh, favorites, history, and safe deletion.
- Add SQLite schema migrations and tests.

### Phase 3 — Playback parity
- Implement audio/video playback, queue, seeking, 10-second skip, previous/next, background audio, orientation, subtitles/audio tracks where supported, and reliable Android Back handling.

### Phase 4 — Connect and Convert parity
- Port the existing companion pairing and encryption behavior.
- Port the existing media conversion workflow and validate its actual inputs/outputs on Android.

### Phase 5 — Windows interoperability and hotspot casting
- Inspect and align the Windows app's companion protocol.
- Implement secure local discovery/pairing, streaming, remote commands, reconnect, and fallback manual connection.

### Phase 6 — QA and release
- Run Dart formatting, static analysis, unit/widget tests, and Android release builds.
- Test on a real Android phone and Windows PC connected through the phone hotspot, with mobile data disabled.
- Verify old Expo app remains buildable until parity is accepted.
- Publish APK and Windows installer only after successful QA and user approval.

## Acceptance criteria

- Every existing mobile screen and core workflow has a Flutter equivalent, including Connect and Convert.
- Existing user data is preserved or a tested migration/export path is provided.
- Android playback, media permissions, deletion, and Back navigation work on a real device.
- Mobile and Windows can pair and stream over the phone hotspot without internet on supported devices.
- Remote playback controls stay synchronized with desktop playback.
- CI passes; no unreviewed changes are merged to `main`.
