import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { colors } from "@/theme";
import {
  getFavoriteMedia,
  getRecentHistory,
  getSavedMedia,
  LocalMedia,
  setMediaFavorite
} from "@/database";
import { scanDeviceMedia } from "@/mediaScanner";
import { usePlayerStore } from "@/playerStore";

type Filter = "all" | "audio" | "video" | "favorites" | "recent";

function formatDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "—";
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  return minutes > 59
    ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`
    : `${minutes}:${String(remainder).padStart(2, "0")}`;
}

export default function LibraryScreen() {
  const [items, setItems] = useState<LocalMedia[]>([]);
  const [favorites, setFavorites] = useState<LocalMedia[]>([]);
  const [recent, setRecent] = useState<LocalMedia[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");

  const loadSaved = useCallback(async () => {
    try {
      const [saved, favoriteItems, recentItems] = await Promise.all([
        getSavedMedia(),
        getFavoriteMedia(),
        getRecentHistory()
      ]);
      setItems(saved);
      setFavorites(favoriteItems);
      setRecent(recentItems);
    } catch {
      setError("Could not open the local media database.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadSaved();
    }, [loadSaved])
  );

  const scan = async () => {
    setScanning(true);
    setError("");
    try {
      const result = await scanDeviceMedia();
      if (!result.permissionGranted) {
        setError("Media permission was not granted. Allow audio and video access in Android settings, then try again.");
        return;
      }
      setItems(result.items);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Media scan failed. Please try again.");
    } finally {
      setScanning(false);
      setLoading(false);
    }
  };

  const toggleFavorite = async (item: LocalMedia) => {
    const isFavorite = favorites.some((saved) => saved.id === item.id);
    try {
      await setMediaFavorite(item, !isFavorite);
      setFavorites((current) => isFavorite
        ? current.filter((saved) => saved.id !== item.id)
        : [item, ...current.filter((saved) => saved.id !== item.id)]);
    } catch {
      setError("Could not update favorites. Please try again.");
    }
  };

  const visibleItems = useMemo(() => {
    if (filter === "favorites") return favorites;
    if (filter === "recent") return recent;
    if (filter === "audio" || filter === "video") return items.filter((item) => item.mediaType === filter);
    return items;
  }, [items, favorites, recent, filter]);

  const audioCount = items.filter((item) => item.mediaType === "audio").length;
  const videoCount = items.filter((item) => item.mediaType === "video").length;
  const filterOptions: { value: Filter; label: string }[] = [
    { value: "all", label: "All media" },
    { value: "audio", label: "Music" },
    { value: "video", label: "Videos" },
    { value: "favorites", label: "Favorites" },
    { value: "recent", label: "Recently played" }
  ];

  const openPlayer = (item: LocalMedia) => {
    usePlayerStore.getState().setQueue(visibleItems, item.id);
    router.push({
      pathname: "/player",
      params: { id: item.id, uri: item.uri, filename: item.filename, mediaType: item.mediaType, duration: String(item.duration) }
    });
  };

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>ON THIS DEVICE</Text>
          <Text style={styles.title}>Your Library</Text>
          <Text style={styles.subtitle}>{items.length} files · {audioCount} audio · {videoCount} video</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Scan device media" onPress={scan} disabled={scanning} style={styles.scanButton}>
          {scanning ? <ActivityIndicator color={colors.background} /> : <Ionicons name="scan-outline" size={20} color={colors.background} />}
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {filterOptions.map((option) => (
          <Pressable key={option.value} onPress={() => setFilter(option.value)} style={[styles.filter, filter === option.value && styles.filterActive]}>
            <Text style={[styles.filterText, filter === option.value && styles.filterTextActive]}>{option.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {error ? <View style={styles.errorBox}><Ionicons name="alert-circle-outline" size={18} color={colors.danger} /><Text style={styles.errorText}>{error}</Text></View> : null}

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.accent} /><Text style={styles.emptyText}>Loading your library…</Text></View>
      ) : visibleItems.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}><Ionicons name={filter === "favorites" ? "heart-outline" : filter === "recent" ? "time-outline" : "musical-notes-outline"} size={32} color={colors.accent} /></View>
          <Text style={styles.emptyTitle}>
            {filter === "favorites" ? "No favorites yet" : filter === "recent" ? "Nothing played yet" : items.length === 0 ? "Your library is waiting" : "Nothing in this filter"}
          </Text>
          <Text style={styles.emptyText}>
            {filter === "favorites" ? "Tap the heart beside any track to keep it here." : filter === "recent" ? "Your recently played audio and videos will appear here." : "Scan your device to find music and videos stored on this phone."}
          </Text>
          {filter === "all" || filter === "audio" || filter === "video" ? (
            <Pressable onPress={scan} disabled={scanning} style={styles.primaryButton}>
              {scanning ? <ActivityIndicator color={colors.background} /> : <Text style={styles.primaryText}>Scan device</Text>}
            </Pressable>
          ) : null}
        </View>
      ) : (
        <FlatList
          data={visibleItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const isFavorite = favorites.some((saved) => saved.id === item.id);
            return (
              <View style={styles.mediaRow}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Play ${item.filename}`} onPress={() => openPlayer(item)} style={styles.playRow}>
                  <View style={styles.mediaIcon}>
                    <Ionicons name={item.mediaType === "audio" ? "musical-note" : "videocam"} size={21} color={colors.accent} />
                  </View>
                  <View style={styles.mediaInfo}>
                    <Text style={styles.filename} numberOfLines={1}>{item.filename}</Text>
                    <Text style={styles.meta}>{item.mediaType === "audio" ? "Audio" : "Video"} · {formatDuration(item.duration)}</Text>
                  </View>
                  <Ionicons name="play-circle-outline" size={25} color={colors.muted} />
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={isFavorite ? "Remove from favorites" : "Add to favorites"} onPress={() => void toggleFavorite(item)} style={styles.favoriteButton}>
                  <Ionicons name={isFavorite ? "heart" : "heart-outline"} size={21} color={isFavorite ? colors.accent : colors.muted} />
                </Pressable>
              </View>
            );
          }}
        />
      )}
      {scanning ? <View style={styles.scanStatus}><ActivityIndicator size="small" color={colors.accent} /><Text style={styles.scanStatusText}>Scanning device media…</Text></View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 20, paddingTop: 42 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  eyebrow: { color: colors.accent, fontSize: 11, fontWeight: "800", letterSpacing: 1.7 },
  title: { color: colors.text, fontSize: 29, fontWeight: "800", marginTop: 5 },
  subtitle: { color: colors.muted, fontSize: 12, marginTop: 5 },
  scanButton: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" },
  filters: { flexDirection: "row", gap: 9, paddingVertical: 20 },
  filter: { borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 15 },
  filterActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  filterText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  filterTextActive: { color: colors.background },
  errorBox: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.surface, borderRadius: 12, padding: 12, marginBottom: 12 },
  errorText: { color: colors.danger, fontSize: 12, flex: 1, lineHeight: 18 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 },
  emptyIcon: { width: 70, height: 70, borderRadius: 22, backgroundColor: colors.surfaceRaised, alignItems: "center", justifyContent: "center", marginBottom: 18 },
  emptyTitle: { color: colors.text, fontSize: 19, fontWeight: "800" },
  emptyText: { color: colors.muted, fontSize: 13, lineHeight: 20, textAlign: "center", marginTop: 9 },
  primaryButton: { backgroundColor: colors.accent, borderRadius: 13, paddingHorizontal: 24, paddingVertical: 13, marginTop: 20 },
  primaryText: { color: colors.background, fontWeight: "800" },
  list: { paddingBottom: 28 },
  mediaRow: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingLeft: 12, paddingRight: 7, marginBottom: 9 },
  playRow: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  mediaIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.surfaceRaised, alignItems: "center", justifyContent: "center" },
  mediaInfo: { flex: 1 },
  filename: { color: colors.text, fontSize: 13, fontWeight: "700" },
  meta: { color: colors.muted, fontSize: 11, marginTop: 5 },
  favoriteButton: { width: 42, height: 46, alignItems: "center", justifyContent: "center" },
  scanStatus: { position: "absolute", left: 20, right: 20, bottom: 16, backgroundColor: colors.surfaceRaised, borderRadius: 12, padding: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 },
  scanStatusText: { color: colors.text, fontSize: 12, fontWeight: "600" }
});