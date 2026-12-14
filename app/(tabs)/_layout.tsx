import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme";

const items = [
  { name: "index", title: "Home", icon: "home-outline" },
  { name: "library", title: "Library", icon: "albums-outline" },
  { name: "connect", title: "Connect", icon: "desktop-outline" },
  { name: "convert", title: "Convert", icon: "swap-horizontal-outline" },
  { name: "settings", title: "Settings", icon: "settings-outline" },
] as const;

export default function TabLayout() {
  return <Tabs screenOptions={{
    headerShown: false,
    tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 64, paddingTop: 7, paddingBottom: 7 },
    tabBarActiveTintColor: colors.accent,
    tabBarInactiveTintColor: colors.muted,
  }}>
    {items.map((item) => <Tabs.Screen key={item.name} name={item.name} options={{
      title: item.title,
      tabBarIcon: ({ color, size }) => <Ionicons name={item.icon} color={color} size={size} />
    }} />)}
  </Tabs>;
}