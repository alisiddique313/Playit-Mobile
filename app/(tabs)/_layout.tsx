import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme";

const items = [
  { name: "index", title: "Video", icon: "videocam-outline" },
  { name: "music", title: "Music", icon: "musical-notes-outline" },
  { name: "convert", title: "Effects", icon: "sparkles-outline" },
  { name: "connect", title: "Connect", icon: "desktop-outline" },
  { name: "settings", title: "Me", icon: "person-circle-outline" },
] as const;

export default function TabLayout() {
  return <Tabs screenOptions={{
    headerShown: false,
    tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 1, height: 68, paddingTop: 8, paddingBottom: 9, elevation: 0 },
    tabBarActiveTintColor: colors.accent,
    tabBarInactiveTintColor: colors.muted,
    tabBarLabelStyle: { fontSize: 10, fontWeight: "700" },
  }}>
    {items.map((item) => <Tabs.Screen key={item.name} name={item.name} options={{
      title: item.title,
      tabBarIcon: ({ color, size }) => <Ionicons name={item.icon} color={color} size={size} />
    }} />)}
    <Tabs.Screen name="library" options={{ href: null }} />
  </Tabs>;
}
