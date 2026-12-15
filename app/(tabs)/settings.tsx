import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { colors } from "@/theme";

function MenuRow({ icon, title, detail, onPress }: { icon: keyof typeof Ionicons.glyphMap; title: string; detail: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={s.row}>
    <View style={s.rowIcon}><Ionicons name={icon} size={20} color={colors.accent} /></View>
    <View style={s.rowText}><Text style={s.rowTitle}>{title}</Text><Text style={s.detail}>{detail}</Text></View>
    <Ionicons name="chevron-forward" size={18} color={colors.muted} />
  </Pressable>;
}

export default function MeScreen() {
  return <ScrollView style={s.page} contentContainerStyle={s.content}>
    <Text style={s.eyebrow}>YOUR PLAYit</Text>
    <Text style={s.title}>Me</Text>
    <Text style={s.subtitle}>Your player, your library, your connected devices.</Text>
    <View style={s.profile}>
      <View style={s.avatar}><Ionicons name="person" size={27} color={colors.background} /></View>
      <View style={{ flex: 1 }}><Text style={s.profileTitle}>PLAYit member</Text><Text style={s.detail}>Personal media space</Text></View>
      <View style={s.proBadge}><Text style={s.proText}>MOBILE</Text></View>
    </View>
    <Text style={s.section}>YOUR MEDIA</Text>
    <View style={s.group}>
      <MenuRow icon="albums-outline" title="Full library" detail="Browse all audio and video files" onPress={() => router.push("/(tabs)/library")} />
      <View style={s.divider} />
      <MenuRow icon="heart-outline" title="Favorites & history" detail="Your saved and recently played media" onPress={() => router.push("/(tabs)/library")} />
    </View>
    <Text style={s.section}>DEVICES & TOOLS</Text>
    <View style={s.group}>
      <MenuRow icon="desktop-outline" title="Connect to Windows" detail="Pair and control your desktop player" onPress={() => router.push("/(tabs)/connect")} />
      <View style={s.divider} />
      <MenuRow icon="sparkles-outline" title="Effects & converter" detail="Convert media with your paired PC" onPress={() => router.push("/(tabs)/convert")} />
    </View>
    <View style={s.about}>
      <View style={s.brandMark}><Ionicons name="play" size={20} color={colors.background} /></View>
      <Text style={s.aboutName}>PLAYit</Text>
      <Text style={s.detail}>Your media. Your world.</Text>
      <Text style={s.version}>Version 0.1.0 · Android</Text>
    </View>
  </ScrollView>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: 22, paddingTop: 50, paddingBottom: 40 },
  eyebrow: { color: colors.accent, fontSize: 10, fontWeight: "900", letterSpacing: 1.8 },
  title: { color: colors.text, fontSize: 31, fontWeight: "900", marginTop: 7 },
  subtitle: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 6 },
  profile: { flexDirection: "row", alignItems: "center", gap: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 16, marginTop: 24 },
  avatar: { width: 49, height: 49, borderRadius: 16, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" },
  profileTitle: { color: colors.text, fontSize: 14, fontWeight: "800" },
  detail: { color: colors.muted, fontSize: 11, marginTop: 4 },
  proBadge: { backgroundColor: colors.surfaceRaised, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 6 },
  proText: { color: colors.accent, fontSize: 9, fontWeight: "900", letterSpacing: 1 },
  section: { color: colors.muted, fontSize: 10, fontWeight: "900", letterSpacing: 1.4, marginTop: 27, marginBottom: 10 },
  group: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: 13 },
  row: { minHeight: 70, flexDirection: "row", alignItems: "center", gap: 12 },
  rowIcon: { width: 39, height: 39, borderRadius: 12, backgroundColor: colors.surfaceRaised, alignItems: "center", justifyContent: "center" },
  rowText: { flex: 1 },
  rowTitle: { color: colors.text, fontSize: 13, fontWeight: "700" },
  divider: { height: 1, backgroundColor: colors.border, marginLeft: 51 },
  about: { alignItems: "center", marginTop: 34 },
  brandMark: { width: 43, height: 43, borderRadius: 14, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  aboutName: { color: colors.text, fontSize: 18, fontWeight: "900" },
  version: { color: colors.muted, fontSize: 10, marginTop: 12 }
});
