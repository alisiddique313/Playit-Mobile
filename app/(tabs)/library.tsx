import { Text, View, StyleSheet } from "react-native";
import { colors } from "@/theme";
export default function LibraryScreen() {
  return <View style={s.page}><Text style={s.title}>Your Library</Text><Text style={s.body}>Media scanning and local playback are the next implementation step.</Text></View>;
}
const s = StyleSheet.create({ page: { flex: 1, backgroundColor: colors.background, padding: 24, paddingTop: 42 }, title: { color: colors.text, fontSize: 28, fontWeight: "800" }, body: { color: colors.muted, marginTop: 12, lineHeight: 22 } });