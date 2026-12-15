import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Redirect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme";

export default function Index() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 950);
    return () => clearTimeout(timer);
  }, []);
  if (ready) return <Redirect href="/(tabs)" />;
  return <View style={styles.page}>
    <View style={styles.logo}><Ionicons name="play" size={35} color={colors.background} /></View>
    <Text style={styles.name}>PLAY<Text style={styles.accent}>it</Text></Text>
    <Text style={styles.tagline}>YOUR MEDIA. YOUR WORLD.</Text>
    <ActivityIndicator color={colors.accent} style={styles.loader} />
  </View>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" },
  logo: { width: 78, height: 78, borderRadius: 26, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center", marginBottom: 18 },
  name: { color: colors.text, fontSize: 36, fontWeight: "900", letterSpacing: -1.5 },
  accent: { color: colors.accent },
  tagline: { color: colors.muted, fontSize: 10, fontWeight: "800", letterSpacing: 2, marginTop: 8 },
  loader: { marginTop: 42 }
});
