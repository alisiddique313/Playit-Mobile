import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, BackHandler, Pressable, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import * as ScreenOrientation from "expo-screen-orientation";
import { StatusBar } from "expo-status-bar";
import { colors } from "@/theme";
import { recordPlayback } from "@/database";
import { usePlayerStore } from "@/playerStore";

type MediaType = "audio" | "video";

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const value = Math.floor(seconds);
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}

function AudioPlayerScreen({ uri, filename, onNext, onPrevious, canNext, canPrevious }: {
  uri: string; filename: string; onNext: () => void; onPrevious: () => void; canNext: boolean; canPrevious: boolean;
}) {
  const player = useAudioPlayer(uri, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    player.play();
    return () => player.pause();
  }, [player]);

  const seek = (delta: number) => {
    const duration = status.duration || 0;
    player.seekTo(Math.max(0, Math.min(duration, status.currentTime + delta)));
  };

  return (
    <View style={styles.content}>
      <View style={styles.artwork}>
        <Ionicons name="musical-notes" size={74} color={colors.accent} />
      </View>
      <Text style={styles.fileType}>NOW PLAYING · AUDIO</Text>
      <Text style={styles.trackTitle} numberOfLines={2}>{filename}</Text>
      <Text style={styles.subtitle}>{status.isLoaded ? "Ready to play" : "Loading audio…"}</Text>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${status.duration > 0 ? Math.min(100, (status.currentTime / status.duration) * 100) : 0}%` }]} />
      </View>
      <View style={styles.timeRow}>
        <Text style={styles.time}>{formatTime(status.currentTime)}</Text>
        <Text style={styles.time}>{formatTime(status.duration)}</Text>
      </View>
      <View style={styles.controls}>
        <Pressable onPress={() => seek(-10)} style={styles.sideControl}><Ionicons name="play-back" size={25} color={colors.text} /></Pressable>
        <Pressable onPress={() => status.playing ? player.pause() : player.play()} style={styles.playButton}>
          <Ionicons name={status.playing ? "pause" : "play"} size={30} color={colors.background} />
        </Pressable>
        <Pressable onPress={() => seek(10)} style={styles.sideControl}><Ionicons name="play-forward" size={25} color={colors.text} /></Pressable>
      </View>
      <View style={styles.queueControls}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous track" disabled={!canPrevious} onPress={onPrevious} style={styles.queueButton}>
          <Ionicons name="play-skip-back" size={19} color={canPrevious ? colors.text : colors.muted} />
          <Text style={styles.queueText}>Previous</Text>
        </Pressable>
        <Text style={styles.queueLabel}>PLAY QUEUE</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next track" disabled={!canNext} onPress={onNext} style={styles.queueButton}>
          <Text style={styles.queueText}>Next</Text>
          <Ionicons name="play-skip-forward" size={19} color={canNext ? colors.text : colors.muted} />
        </Pressable>
      </View>
      {!status.isLoaded ? <ActivityIndicator color={colors.accent} style={{ marginTop: 18 }} /> : null}
    </View>
  );
}

function VideoPlayerScreen({ uri, filename, onNext, onPrevious, onBack, canNext, canPrevious }: {
  uri: string; filename: string; onNext: () => void; onPrevious: () => void; onBack: () => void; canNext: boolean; canPrevious: boolean;
}) {
  const [autoRotate, setAutoRotate] = useState(true);
  const [progressWidth, setProgressWidth] = useState(0);
  const player = useVideoPlayer({ uri }, (instance) => {
    instance.timeUpdateEventInterval = 0.5;
  });
  const { isPlaying } = useEvent(player, "playingChange", { isPlaying: player.playing });
  const timeUpdate = useEvent(player, "timeUpdate");
  const currentTime = timeUpdate?.currentTime ?? player.currentTime;
  const statusChange = useEvent(player, "statusChange");
  const status = statusChange?.status ?? player.status;
  const error = statusChange?.error;

  useEffect(() => {
    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.ALL).catch(() => undefined);
    player.play();
    return () => {
      player.pause();
      void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => undefined);
    };
  }, [player]);

  const toggleRotation = async () => {
    try {
      if (autoRotate) {
        const orientation = await ScreenOrientation.getOrientationAsync();
        const isLandscape = orientation === ScreenOrientation.Orientation.LANDSCAPE_LEFT
          || orientation === ScreenOrientation.Orientation.LANDSCAPE_RIGHT;
        await ScreenOrientation.lockAsync(
          isLandscape ? ScreenOrientation.OrientationLock.LANDSCAPE : ScreenOrientation.OrientationLock.PORTRAIT_UP
        );
        setAutoRotate(false);
      } else {
        await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.ALL);
        setAutoRotate(true);
      }
    } catch {
      // Keep the current setting if the device does not allow an orientation change.
    }
  };

  const seek = (delta: number) => {
    player.currentTime = Math.max(0, Math.min(player.duration || 0, currentTime + delta));
  };

  const seekToPosition = (positionX: number) => {
    if (progressWidth <= 0 || player.duration <= 0) return;
    player.currentTime = Math.max(0, Math.min(player.duration, (positionX / progressWidth) * player.duration));
  };

  return (
    <View style={styles.videoPage}>
      <StatusBar hidden />
      <VideoView player={player} style={styles.videoFullscreen} nativeControls={false} contentFit="contain" />
      <View style={styles.videoOverlay}>
        <View style={styles.videoTopBar}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close video player" onPress={onBack} style={styles.videoIconButton}>
            <Ionicons name="arrow-back" size={23} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.videoHeaderTitle} numberOfLines={1}>{filename}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={autoRotate ? "Lock screen rotation" : "Enable automatic rotation"}
            onPress={() => void toggleRotation()}
            style={[styles.videoIconButton, !autoRotate && styles.videoIconButtonActive]}
          >
            <Ionicons name={autoRotate ? "sync" : "lock-closed"} size={21} color="#FFFFFF" />
          </Pressable>
        </View>

        {status === "loading" ? <ActivityIndicator color={colors.accent} style={styles.videoLoading} /> : null}
        {status === "error" ? <Text style={styles.error}>{error?.message || "This video could not be played."}</Text> : null}

        <View style={styles.videoBottomPanel}>
          <Text style={styles.videoNowPlaying} numberOfLines={1}>NOW PLAYING · {autoRotate ? "AUTO ROTATE" : "ROTATION LOCKED"}</Text>
          <Pressable
            accessibilityRole="adjustable"
            accessibilityLabel="Video progress"
            accessibilityValue={{ min: 0, max: Math.floor(player.duration || 0), now: Math.floor(currentTime) }}
            onLayout={(event) => setProgressWidth(event.nativeEvent.layout.width)}
            onPress={(event) => seekToPosition(event.nativeEvent.locationX)}
            style={styles.progressTrack}
          >
            <View style={[styles.progressFill, { width: `${player.duration > 0 ? Math.min(100, (currentTime / player.duration) * 100) : 0}%` }]} />
          </Pressable>
          <View style={styles.timeRow}>
            <Text style={styles.time}>{formatTime(currentTime)}</Text>
            <Text style={styles.time}>{formatTime(player.duration)}</Text>
          </View>
          <View style={styles.controls}>
            <Pressable onPress={() => seek(-10)} style={styles.sideControl}><Ionicons name="play-back" size={27} color="#FFFFFF" /></Pressable>
            <Pressable onPress={() => isPlaying ? player.pause() : player.play()} style={styles.playButton}>
              <Ionicons name={isPlaying ? "pause" : "play"} size={30} color={colors.background} />
            </Pressable>
            <Pressable onPress={() => seek(10)} style={styles.sideControl}><Ionicons name="play-forward" size={27} color="#FFFFFF" /></Pressable>
          </View>
          <View style={styles.queueControls}>
            <Pressable accessibilityRole="button" accessibilityLabel="Previous video" disabled={!canPrevious} onPress={onPrevious} style={styles.queueButton}>
              <Ionicons name="play-skip-back" size={19} color={canPrevious ? "#FFFFFF" : colors.muted} />
              <Text style={styles.videoQueueText}>Previous</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Next video" disabled={!canNext} onPress={onNext} style={styles.queueButton}>
              <Text style={styles.videoQueueText}>Next</Text>
              <Ionicons name="play-skip-forward" size={19} color={canNext ? "#FFFFFF" : colors.muted} />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function PlayerScreen() {
  const params = useLocalSearchParams<{ id?: string; uri?: string; filename?: string; mediaType?: string; duration?: string }>();
  const queue = usePlayerStore((state) => state.queue);
  const currentIndex = usePlayerStore((state) => state.currentIndex);
  const next = usePlayerStore((state) => state.next);
  const previous = usePlayerStore((state) => state.previous);
  const clearQueue = usePlayerStore((state) => state.clearQueue);
  const queuedItem = queue.length > 0 ? queue[currentIndex] : null;
  const id = queuedItem?.id ?? (typeof params.id === "string" ? params.id : "");
  const uri = queuedItem?.uri ?? (typeof params.uri === "string" ? params.uri : "");
  const filename = queuedItem?.filename ?? (typeof params.filename === "string" ? params.filename : "Unknown media");
  const mediaType: MediaType = queuedItem?.mediaType ?? (params.mediaType === "video" ? "video" : "audio");
  const duration = queuedItem?.duration ?? (Number(params.duration) || 0);
  // Always return to the correct library tab. router.back() can pop the
  // root player route and close the app when the player was opened directly.
  const returnToLibrary = useCallback(() => {
    // Replace the player route with the tab navigator root. This clears the
    // player from the Android back stack instead of returning to the app root.
    router.replace(mediaType === "video" ? "/(tabs)" : "/(tabs)/music");
  }, [mediaType]);
  const canPrevious = queue.length > 0 && currentIndex > 0;
  const canNext = queue.length > 0 && currentIndex < queue.length - 1;

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      returnToLibrary();
      return true;
    });
    return () => subscription.remove();
  }, [returnToLibrary]);

  useEffect(() => {
    if (!id || !uri) return;
    void recordPlayback({ id, uri, filename, mediaType, duration, modifiedAt: 0 }).catch(() => undefined);
  }, [id, uri, filename, mediaType, duration]);

  useEffect(() => () => clearQueue(), [clearQueue]);

  if (!uri) {
    return <View style={styles.page}><View style={styles.content}><Text style={styles.error}>Media file URI is missing. Return to your library and select a file again.</Text></View></View>;
  }

  if (mediaType === "video") {
    return <VideoPlayerScreen key={id} uri={uri} filename={filename} onNext={next} onPrevious={previous} onBack={returnToLibrary} canNext={canNext} canPrevious={canPrevious} />;
  }

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={returnToLibrary} style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>PLAYIT PLAYER</Text>
        <View style={styles.headerSpacer} />
      </View>
      <AudioPlayerScreen key={id} uri={uri} filename={filename} onNext={next} onPrevious={previous} canNext={canNext} canPrevious={canPrevious} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  header: { height: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18 },
  backButton: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  headerTitle: { color: colors.muted, fontSize: 11, fontWeight: "800", letterSpacing: 2 },
  headerSpacer: { width: 40 },
  content: { flex: 1, alignItems: "center", justifyContent: "center", padding: 25 },
  artwork: { width: 230, height: 230, borderRadius: 34, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", marginBottom: 35 },
  fileType: { color: colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 2, marginBottom: 12 },
  trackTitle: { color: colors.text, fontSize: 20, fontWeight: "800", textAlign: "center", paddingHorizontal: 24 },
  subtitle: { color: colors.muted, fontSize: 12, marginTop: 9 },
  progressTrack: { height: 5, borderRadius: 5, backgroundColor: colors.surfaceRaised, width: "100%", marginTop: 34, overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: colors.accent, borderRadius: 5 },
  timeRow: { width: "100%", flexDirection: "row", justifyContent: "space-between", marginTop: 9 },
  time: { color: colors.muted, fontSize: 11, fontVariant: ["tabular-nums"] },
  controls: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 34, marginTop: 32 },
  queueControls: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: "100%", marginTop: 22 },
  queueButton: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 10, paddingHorizontal: 6 },
  queueText: { color: colors.text, fontSize: 12, fontWeight: "700" },
  queueLabel: { color: colors.muted, fontSize: 9, fontWeight: "800", letterSpacing: 1.5 },
  sideControl: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  playButton: { width: 68, height: 68, borderRadius: 34, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" },
  videoPage: { flex: 1, backgroundColor: "#000" },
  videoFullscreen: { ...StyleSheet.absoluteFillObject },
  videoOverlay: { flex: 1, justifyContent: "space-between", paddingTop: 14, paddingBottom: 22, paddingHorizontal: 20 },
  videoTopBar: { flexDirection: "row", alignItems: "center", gap: 12 },
  videoIconButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(0,0,0,0.55)", alignItems: "center", justifyContent: "center" },
  videoIconButtonActive: { backgroundColor: colors.accent },
  videoHeaderTitle: { flex: 1, color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  videoBottomPanel: { backgroundColor: "rgba(0,0,0,0.58)", borderRadius: 18, padding: 16 },
  videoNowPlaying: { color: colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 1.4 },
  videoQueueText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  videoLoading: { position: "absolute", alignSelf: "center", top: "48%" },
  error: { color: colors.danger, textAlign: "center", lineHeight: 21, marginTop: 15 }
});
