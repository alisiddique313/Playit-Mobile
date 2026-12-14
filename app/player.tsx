import { useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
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
        <Pressable accessibilityRole="button" accessibilityLabel="Previous video" disabled={!canPrevious} onPress={onPrevious} style={styles.queueButton}>
          <Ionicons name="play-skip-back" size={19} color={canPrevious ? colors.text : colors.muted} />
          <Text style={styles.queueText}>Previous</Text>
        </Pressable>
        <Text style={styles.queueLabel}>PLAY QUEUE</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next video" disabled={!canNext} onPress={onNext} style={styles.queueButton}>
          <Text style={styles.queueText}>Next</Text>
          <Ionicons name="play-skip-forward" size={19} color={canNext ? colors.text : colors.muted} />
        </Pressable>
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
      {status.error ? <Text style={styles.error}>{status.error}</Text> : null}
    </View>
  );
}

function VideoPlayerScreen({ uri, filename, onNext, onPrevious, canNext, canPrevious }: {
  uri: string; filename: string; onNext: () => void; onPrevious: () => void; canNext: boolean; canPrevious: boolean;
}) {
  const player = useVideoPlayer({ uri }, (instance) => {
    instance.timeUpdateEventInterval = 0.5;
  });
  const { isPlaying } = useEvent(player, "playingChange", { isPlaying: player.playing });
  const { currentTime } = useEvent(player, "timeUpdate", { currentTime: player.currentTime });
  const { status, error } = useEvent(player, "statusChange", { status: player.status, error: undefined as string | undefined });

  useEffect(() => {
    player.play();
    return () => player.pause();
  }, [player]);

  const seek = (delta: number) => {
    player.currentTime = Math.max(0, Math.min(player.duration || 0, currentTime + delta));
  };

  return (
    <View style={styles.videoContent}>
      <View style={styles.videoFrame}>
        <VideoView player={player} style={styles.video} nativeControls={false} contentFit="contain" allowsFullscreen />
        {status === "loading" ? <ActivityIndicator color={colors.accent} style={styles.videoLoading} /> : null}
      </View>
      <Text style={styles.fileType}>NOW PLAYING · VIDEO</Text>
      <Text style={styles.trackTitle} numberOfLines={2}>{filename}</Text>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${player.duration > 0 ? Math.min(100, (currentTime / player.duration) * 100) : 0}%` }]} />
      </View>
      <View style={styles.timeRow}>
        <Text style={styles.time}>{formatTime(currentTime)}</Text>
        <Text style={styles.time}>{formatTime(player.duration)}</Text>
      </View>
      <View style={styles.controls}>
        <Pressable onPress={() => seek(-10)} style={styles.sideControl}><Ionicons name="play-back" size={25} color={colors.text} /></Pressable>
        <Pressable onPress={() => isPlaying ? player.pause() : player.play()} style={styles.playButton}>
          <Ionicons name={isPlaying ? "pause" : "play"} size={30} color={colors.background} />
        </Pressable>
        <Pressable onPress={() => seek(10)} style={styles.sideControl}><Ionicons name="play-forward" size={25} color={colors.text} /></Pressable>
      </View>
      {status === "error" ? <Text style={styles.error}>{error?.message || "This video could not be played."}</Text> : null}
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
  const canPrevious = queue.length > 0 && currentIndex > 0;
  const canNext = queue.length > 0 && currentIndex < queue.length - 1;

  useEffect(() => {
    if (!id || !uri) return;
    void recordPlayback({ id, uri, filename, mediaType, duration, modifiedAt: 0 }).catch(() => undefined);
  }, [id, uri, filename, mediaType, duration]);

  useEffect(() => () => clearQueue(), [clearQueue]);

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>PLAYIT PLAYER</Text>
        <View style={styles.headerSpacer} />
      </View>
      {!uri ? (
        <View style={styles.content}><Text style={styles.error}>Media file URI is missing. Return to your library and select a file again.</Text></View>
      ) : mediaType === "video" ? (
        <VideoPlayerScreen key={id} uri={uri} filename={filename} onNext={next} onPrevious={previous} canNext={canNext} canPrevious={canPrevious} />
      ) : (
        <AudioPlayerScreen key={id} uri={uri} filename={filename} onNext={next} onPrevious={previous} canNext={canNext} canPrevious={canPrevious} />
      )}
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
  queueControls: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: "100%", marginTop: 28 },
  queueButton: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 10, paddingHorizontal: 6 },
  queueText: { color: colors.text, fontSize: 12, fontWeight: "700" },
  queueLabel: { color: colors.muted, fontSize: 9, fontWeight: "800", letterSpacing: 1.5 },
  sideControl: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  playButton: { width: 68, height: 68, borderRadius: 34, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" },
  videoContent: { flex: 1, padding: 20, justifyContent: "center" },
  videoFrame: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#000", borderRadius: 16, overflow: "hidden", justifyContent: "center" },
  video: { width: "100%", height: "100%" },
  videoLoading: { position: "absolute", alignSelf: "center" },
  error: { color: colors.danger, textAlign: "center", lineHeight: 21, marginTop: 15 },
});