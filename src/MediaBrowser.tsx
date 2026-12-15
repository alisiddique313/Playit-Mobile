import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as MediaLibrary from "expo-media-library";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { colors } from "@/theme";
import { getFavoriteMedia, getRecentHistory, getSavedMedia, hasCompletedMediaScan, LocalMedia, removeMediaRecord, setMediaFavorite } from "@/database";
import { scanDeviceMedia } from "@/mediaScanner";
import { usePlayerStore } from "@/playerStore";

type Props = { mediaType: "audio" | "video"; title: string; subtitle: string };
type SortMode = "name" | "recent" | "duration";

function durationLabel(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "—";
  const total = Math.floor(seconds);
  return total >= 3600
    ? `${Math.floor(total / 3600)}:${String(Math.floor(total / 60) % 60).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`
    : `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function MediaCard({ item, grid, favorite, onOpen, onFavorite, onDelete, deleting }: {
  item: LocalMedia; grid: boolean; favorite: boolean; onOpen: () => void; onFavorite: () => void; onDelete: () => void; deleting: boolean;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  return <View style={[styles.mediaCard, grid && styles.gridCard]}>
    <Pressable onPress={onOpen} style={[styles.mediaOpen, grid && styles.gridOpen]}>
      <View style={[styles.artwork, grid && styles.gridArtwork]}>
        {item.mediaType === "video" && !imageFailed
          ? <Image source={{ uri: item.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setImageFailed(true)} />
          : null}
        <Ionicons name={item.mediaType === "audio" ? "musical-notes" : "videocam"} size={grid ? 30 : 22} color={colors.accent} />
        {item.mediaType === "video" ? <View style={styles.playOverlay}><Ionicons name="play" size={13} color="#FFFFFF" /></View> : null}
      </View>
      <View style={styles.mediaInfo}>
        <Text numberOfLines={1} style={styles.filename}>{item.filename}</Text>
        <Text style={styles.meta}>{item.mediaType === "audio" ? "Music" : "Video"} · {durationLabel(item.duration)}</Text>
      </View>
    </Pressable>
    <View style={styles.cardActions}>
      <Pressable accessibilityRole="button" accessibilityLabel={favorite ? "Remove favorite" : "Add favorite"} onPress={onFavorite} style={styles.favorite}>
        <Ionicons name={favorite ? "heart" : "heart-outline"} size={20} color={favorite ? colors.accent : colors.muted} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="More options" disabled={deleting} onPress={onDelete} style={styles.moreButton}>
        {deleting ? <ActivityIndicator size="small" color={colors.accent} /> : <Ionicons name="ellipsis-vertical" size={20} color={colors.muted} />}
      </Pressable>
    </View>
  </View>;
}

export default function MediaBrowser({ mediaType, title, subtitle }: Props) {
  const [items, setItems] = useState<LocalMedia[]>([]);
  const [favorites, setFavorites] = useState<LocalMedia[]>([]);
  const [recent, setRecent] = useState<LocalMedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("name");
  const [grid, setGrid] = useState(true);
  const [filter, setFilter] = useState<"all" | "favorites" | "recent">("all");
  const [error, setError] = useState("");
  const [permissionModalVisible, setPermissionModalVisible] = useState(false);
  const [permissionCanAskAgain, setPermissionCanAskAgain] = useState(true);
  const [permissionChecking, setPermissionChecking] = useState(mediaType === "video");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [saved, favs, history] = await Promise.all([getSavedMedia(), getFavoriteMedia(), getRecentHistory()]);
      setItems(saved);
      setFavorites(favs);
      setRecent(history);
    } catch {
      setError("Could not load your media library.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    let active = true;

    const prepareScreen = async () => {
      if (mediaType !== "video") {
        await load();
        return;
      }

      setPermissionChecking(true);
      try {
        const permission = await MediaLibrary.getPermissionsAsync(false, ["video"]);
        if (!active) return;
        setPermissionCanAskAgain(permission.canAskAgain);
        if (!permission.granted) {
          setItems([]);
          setPermissionModalVisible(true);
          return;
        }

        setPermissionModalVisible(false);
        // Restore the saved library immediately; do not rescan every time this tab is opened.
        await load();
        if (!active) return;

        const scanComplete = await hasCompletedMediaScan("video");
        if (!active) return;
        if (!scanComplete) {
          setLoading(true);
          await scanDeviceMedia("video");
          if (!active) return;
          await load();
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Could not prepare the video library.");
      } finally {
        if (active) {
          setPermissionChecking(false);
          setLoading(false);
        }
      }
    };

    void prepareScreen();
    return () => { active = false; };
  }, [load, mediaType]));

  const scan = async () => {
    setScanning(true);
    setError("");
    try {
      const result = await scanDeviceMedia(mediaType);
      if (!result.permissionGranted) setError("Allow audio and video access to scan this device.");
      else { setItems(result.items); await load(); }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Media scan failed. Try again.");
    } finally {
      setScanning(false);
      setLoading(false);
    }
  };

  const visible = useMemo(() => {
    const source = filter === "favorites" ? favorites : filter === "recent" ? recent : items;
    return source.filter((item) => item.mediaType === mediaType && item.filename.toLowerCase().includes(query.trim().toLowerCase()))
      .sort((a, b) => sort === "name" ? a.filename.localeCompare(b.filename) : sort === "duration" ? b.duration - a.duration : b.modifiedAt - a.modifiedAt);
  }, [items, favorites, recent, filter, mediaType, query, sort]);

  const open = (item: LocalMedia) => {
    usePlayerStore.getState().setQueue(visible, item.id);
    router.push({ pathname: "/player", params: { id: item.id, uri: item.uri, filename: item.filename, mediaType: item.mediaType, duration: String(item.duration) } });
  };

  const requestVideoPermission = async () => {
    try {
      if (!permissionCanAskAgain) {
        await Linking.openSettings();
        return;
      }
      const permission = await MediaLibrary.requestPermissionsAsync(false, ["video"]);
      setPermissionCanAskAgain(permission.canAskAgain);
      if (!permission.granted) {
        setPermissionModalVisible(true);
        return;
      }
      setPermissionModalVisible(false);
      setLoading(true);
      const result = await scanDeviceMedia("video");
      if (result.permissionGranted) await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not request video permission.");
    } finally {
      setPermissionChecking(false);
      setLoading(false);
    }
  };

  const toggleFavorite = async (item: LocalMedia) => {
    const exists = favorites.some((saved) => saved.id === item.id);
    try {
      await setMediaFavorite(item, !exists);
      setFavorites((current) => exists ? current.filter((saved) => saved.id !== item.id) : [item, ...current]);
    } catch { setError("Could not update favorites."); }
  };

  const confirmDelete = async (item: LocalMedia) => {
    setDeletingId(item.id);
    setError("");
    try {
      // Android shows its own system confirmation before removing the media file.
      const deleted = await MediaLibrary.deleteAssetsAsync([item.id]);
      if (!deleted) {
        setError("The media file was not deleted.");
        return;
      }
      await removeMediaRecord(item.id);
      setItems((current) => current.filter((saved) => saved.id !== item.id));
      setFavorites((current) => current.filter((saved) => saved.id !== item.id));
      setRecent((current) => current.filter((saved) => saved.id !== item.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete this media file.");
    } finally {
      setDeletingId(null);
    }
  };

  const askDelete = (item: LocalMedia) => {
    Alert.alert(
      "Delete permanently?",
      `“${item.filename}” will be removed from your device. This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => { void confirmDelete(item); } }
      ]
    );
  };

  const total = items.filter((item) => item.mediaType === mediaType).length;
  const cycleSort = () => setSort((current) => current === "name" ? "recent" : current === "recent" ? "duration" : "name");

  return <View style={styles.page}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      <View style={styles.topline}>
        <View style={styles.brand}><View style={styles.brandIcon}><Ionicons name="play" size={17} color={colors.background} /></View><Text style={styles.brandName}>PLAY<Text style={styles.brandAccent}>it</Text></Text></View>
        <Pressable onPress={() => router.push("/settings")} style={styles.profile}><Ionicons name="person-outline" size={19} color={colors.text} /></Pressable>
      </View>
      <Text style={styles.eyebrow}>YOUR PERSONAL MEDIA SPACE</Text>
      <Text style={styles.heading}>{title}</Text>
      <Text style={styles.subheading}>{subtitle}</Text>

      <View style={styles.hero}>
        <View style={styles.heroText}>
          <Text style={styles.heroLabel}>MADE FOR YOUR MOMENTS</Text>
          <Text style={styles.heroTitle}>Everything you love, in one place.</Text>
          <Text style={styles.heroCaption}>Play it. Feel it. Enjoy it.</Text>
        </View>
        <View style={styles.heroIcon}><Ionicons name={mediaType === "video" ? "play" : "musical-notes"} size={35} color={colors.accent} /></View>
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search" size={19} color={colors.muted} />
        <TextInput value={query} onChangeText={setQuery} placeholder={`Search ${mediaType === "audio" ? "music" : "videos"}...`} placeholderTextColor={colors.muted} style={styles.searchInput} returnKeyType="search" />
        {query.length > 0 ? <Pressable onPress={() => setQuery("")}><Ionicons name="close-circle" size={18} color={colors.muted} /></Pressable> : null}
      </View>

      <View style={styles.sectionHeader}>
        <View><Text style={styles.sectionTitle}>{mediaType === "audio" ? "Your music" : "Your videos"}</Text><Text style={styles.count}>{total} files on this device</Text></View>
        <View style={styles.actions}>
          <Pressable onPress={cycleSort} style={styles.iconButton}><Ionicons name="swap-vertical" size={18} color={colors.text} /><Text style={styles.actionText}>{sort === "name" ? "Name" : sort === "recent" ? "Recent" : "Duration"}</Text></Pressable>
          <Pressable onPress={() => setGrid((value) => !value)} style={styles.iconButton}><Ionicons name={grid ? "list" : "grid"} size={19} color={colors.text} /></Pressable>
          <Pressable onPress={() => void scan()} disabled={scanning} style={styles.scanButton}>{scanning ? <ActivityIndicator color={colors.background} size="small" /> : <Ionicons name="refresh" size={18} color={colors.background} />}</Pressable>
        </View>
      </View>

      <View style={styles.filters}>
        {(["all", "favorites", "recent"] as const).map((value) => <Pressable key={value} onPress={() => setFilter(value)} style={[styles.filter, filter === value && styles.filterActive]}><Text style={[styles.filterText, filter === value && styles.filterTextActive]}>{value === "all" ? "All" : value === "favorites" ? "Favorites" : "Recently played"}</Text></Pressable>)}
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}
      {loading ? <View style={styles.empty}><ActivityIndicator color={colors.accent} /><Text style={styles.emptyText}>Preparing your library…</Text></View>
        : visible.length === 0 ? <View style={styles.empty}>
          <View style={styles.emptyIcon}><Ionicons name={mediaType === "audio" ? "musical-notes-outline" : "videocam-outline"} size={32} color={colors.accent} /></View>
          <Text style={styles.emptyTitle}>{query ? "No matching files" : filter === "favorites" ? "No favorites yet" : filter === "recent" ? "Nothing played yet" : "Your library is waiting"}</Text>
          <Text style={styles.emptyText}>{query ? "Try another search." : "Scan your device to find your media. Your favorites and playback history stay in your library."}</Text>
          {filter === "all" && !query ? <Pressable onPress={() => void scan()} style={styles.primary}><Text style={styles.primaryText}>Scan this device</Text></Pressable> : null}
        </View> : <FlatList
          key={grid ? "grid" : "list"}
          data={visible}
          numColumns={grid ? 2 : 1}
          scrollEnabled={false}
          keyExtractor={(item) => item.id}
          columnWrapperStyle={grid ? styles.gridRow : undefined}
          contentContainerStyle={styles.mediaList}
          renderItem={({ item }) => <MediaCard item={item} grid={grid} favorite={favorites.some((fav) => fav.id === item.id)} onOpen={() => open(item)} onFavorite={() => void toggleFavorite(item)} onDelete={() => askDelete(item)} deleting={deletingId === item.id} />}
        />}
      <Text style={styles.footer}>YOUR MEDIA. YOUR WORLD. <Text style={styles.footerAccent}>PLAYit.</Text></Text>
    </ScrollView>

    {mediaType === "video" ? (
      <Modal
        animationType="fade"
        transparent
        visible={permissionModalVisible}
        onRequestClose={() => setPermissionModalVisible(true)}
      >
        <View style={styles.permissionBackdrop}>
          <View style={styles.permissionCard}>
            <View style={styles.permissionIcon}>
              <Ionicons name="videocam" size={30} color={colors.accent} />
            </View>
            <Text style={styles.permissionTitle}>Allow video access</Text>
            <Text style={styles.permissionDescription}>
              PLAYit needs access to videos on your device to show them in this tab. Your videos stay on your phone.
            </Text>
            <Pressable onPress={() => void requestVideoPermission()} style={styles.permissionButton}>
              <Text style={styles.permissionButtonText}>{permissionCanAskAgain ? "Allow access" : "Open settings"}</Text>
            </Pressable>
            {permissionChecking ? <ActivityIndicator color={colors.accent} style={{ marginTop: 14 }} /> : null}
          </View>
        </View>
      </Modal>
    ) : null}
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  permissionBackdrop: { flex: 1, backgroundColor: "#000B", justifyContent: "center", alignItems: "center", padding: 24 },
  permissionCard: { width: "100%", maxWidth: 360, backgroundColor: colors.surface, borderRadius: 24, borderWidth: 1, borderColor: colors.border, padding: 24, alignItems: "center" },
  permissionIcon: { width: 66, height: 66, borderRadius: 22, backgroundColor: colors.surfaceRaised, alignItems: "center", justifyContent: "center", marginBottom: 18 },
  permissionTitle: { color: colors.text, fontSize: 21, fontWeight: "900" },
  permissionDescription: { color: colors.muted, fontSize: 13, lineHeight: 20, textAlign: "center", marginTop: 10 },
  permissionButton: { width: "100%", backgroundColor: colors.accent, borderRadius: 13, paddingVertical: 14, alignItems: "center", marginTop: 22 },
  permissionButtonText: { color: colors.background, fontSize: 13, fontWeight: "900" },
  content: { paddingHorizontal: 20, paddingTop: 48, paddingBottom: 36 },
  topline: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 30 },
  brand: { flexDirection: "row", alignItems: "center", gap: 9 },
  brandIcon: { width: 32, height: 32, borderRadius: 11, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" },
  brandName: { color: colors.text, fontSize: 22, fontWeight: "900", letterSpacing: -1 },
  brandAccent: { color: colors.accent },
  profile: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  eyebrow: { color: colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 1.7 },
  heading: { color: colors.text, fontSize: 31, fontWeight: "900", marginTop: 7, letterSpacing: -0.8 },
  subheading: { color: colors.muted, fontSize: 13, marginTop: 5 },
  hero: { minHeight: 145, borderRadius: 22, backgroundColor: "#17251D", borderWidth: 1, borderColor: "#304735", padding: 18, marginTop: 23, flexDirection: "row", alignItems: "center", overflow: "hidden" },
  heroText: { flex: 1, paddingRight: 8 },
  heroLabel: { color: colors.accent, fontSize: 9, fontWeight: "900", letterSpacing: 1.3 },
  heroTitle: { color: "#F4F7FA", fontSize: 20, lineHeight: 25, fontWeight: "900", marginTop: 9 },
  heroCaption: { color: "#B5C5B7", fontSize: 11, marginTop: 8 },
  heroIcon: { width: 68, height: 68, borderRadius: 23, backgroundColor: "#263D2C", alignItems: "center", justifyContent: "center" },
  searchBox: { height: 50, borderRadius: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginTop: 22, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 10 },
  searchInput: { flex: 1, color: colors.text, fontSize: 13 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 27 },
  sectionTitle: { color: colors.text, fontSize: 19, fontWeight: "800" },
  count: { color: colors.muted, fontSize: 11, marginTop: 4 },
  actions: { flexDirection: "row", alignItems: "center", gap: 7 },
  iconButton: { height: 35, paddingHorizontal: 8, borderRadius: 10, backgroundColor: colors.surface, flexDirection: "row", alignItems: "center", gap: 4 },
  actionText: { color: colors.muted, fontSize: 10, fontWeight: "700" },
  scanButton: { width: 35, height: 35, borderRadius: 11, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" },
  filters: { flexDirection: "row", gap: 8, marginTop: 17, marginBottom: 13 },
  filter: { borderWidth: 1, borderColor: colors.border, borderRadius: 18, paddingVertical: 8, paddingHorizontal: 13 },
  filterActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  filterText: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  filterTextActive: { color: colors.background },
  mediaList: { paddingBottom: 12 },
  gridRow: { gap: 10 },
  mediaCard: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 15, marginBottom: 9, padding: 9 },
  gridCard: { flex: 1, minWidth: 0, flexDirection: "column", alignItems: "stretch", padding: 9 },
  mediaOpen: { flex: 1, flexDirection: "row", alignItems: "center", gap: 11 },
  gridOpen: { flexDirection: "column", alignItems: "stretch" },
  artwork: { width: 48, height: 48, borderRadius: 12, backgroundColor: colors.surfaceRaised, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  gridArtwork: { width: "100%", height: 104, borderRadius: 11, marginBottom: 9 },
  playOverlay: { position: "absolute", right: 6, bottom: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: "#0009", alignItems: "center", justifyContent: "center" },
  mediaInfo: { flex: 1, minWidth: 0 },
  filename: { color: colors.text, fontSize: 12, fontWeight: "700" },
  meta: { color: colors.muted, fontSize: 10, marginTop: 5 },
  cardActions: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 2 },
  favorite: { width: 31, height: 36, alignItems: "center", justifyContent: "center" },
  moreButton: { width: 31, height: 36, alignItems: "center", justifyContent: "center" },
  empty: { minHeight: 230, alignItems: "center", justifyContent: "center", paddingHorizontal: 25 },
  emptyIcon: { width: 66, height: 66, borderRadius: 22, backgroundColor: colors.surfaceRaised, alignItems: "center", justifyContent: "center", marginBottom: 15 },
  emptyTitle: { color: colors.text, fontSize: 17, fontWeight: "800" },
  emptyText: { color: colors.muted, fontSize: 12, lineHeight: 19, textAlign: "center", marginTop: 8 },
  primary: { backgroundColor: colors.accent, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 20, marginTop: 16 },
  primaryText: { color: colors.background, fontSize: 12, fontWeight: "800" },
  error: { color: colors.danger, fontSize: 12, marginVertical: 8 },
  footer: { textAlign: "center", color: colors.muted, fontSize: 9, fontWeight: "800", letterSpacing: 1.5, marginTop: 22 },
  footerAccent: { color: colors.accent }
});
