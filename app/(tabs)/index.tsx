import { ScrollView, Text, View, StyleSheet } from "react-native";
import { colors } from "@/theme";

function Tile({ title, detail, icon }: { title: string; detail: string; icon: string }) {
  return <View style={styles.tile}>
    <Text style={styles.tileIcon}>{icon}</Text>
    <Text style={styles.tileTitle}>{title}</Text>
    <Text style={styles.muted}>{detail}</Text>
  </View>;
}

export default function HomeScreen() {
  return <ScrollView style={styles.page} contentContainerStyle={styles.content}>
    <Text style={styles.eyebrow}>PLAYIT MEDIA</Text>
    <Text style={styles.heading}>Your media,{"\n"}your way.</Text>
    <Text style={styles.muted}>A mobile companion for your Playit library and desktop player.</Text>
    <View style={styles.status}><View style={styles.dot} /><Text style={styles.statusText}>Ready to get started</Text></View>
    <Text style={styles.section}>Explore Playit</Text>
    <Tile icon="♫" title="Music & video" detail="Your local media library will live here." />
    <Tile icon="▣" title="Connect desktop" detail="Pair with your Windows Playit player securely." />
    <Tile icon="⇄" title="Media converter" detail="Send conversion jobs to your paired PC." />
    <Text style={styles.note}>Foundation build · Features are being added in stages.</Text>
  </ScrollView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingTop: 38, gap: 14 },
  eyebrow: { color: colors.accent, fontSize: 12, fontWeight: "800", letterSpacing: 2 },
  heading: { color: colors.text, fontSize: 38, fontWeight: "800", lineHeight: 43, marginTop: 8 },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  status: { flexDirection: "row", alignItems: "center", gap: 9, backgroundColor: colors.surface, borderRadius: 14, padding: 14, marginTop: 12 },
  dot: { width: 8, height: 8, borderRadius: 8, backgroundColor: colors.accent },
  statusText: { color: colors.text, fontWeight: "600" },
  section: { color: colors.text, fontWeight: "800", fontSize: 18, marginTop: 20 },
  tile: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 17, gap: 6 },
  tileIcon: { color: colors.accent, fontSize: 23 },
  tileTitle: { color: colors.text, fontWeight: "700", fontSize: 16 },
  note: { color: colors.muted, fontSize: 12, marginTop: 12 }
});