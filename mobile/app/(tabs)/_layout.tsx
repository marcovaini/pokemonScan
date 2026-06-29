import { Tabs } from "expo-router";

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerStyle: { backgroundColor: "#081120" }, headerTintColor: "#f8fafc", tabBarStyle: { backgroundColor: "#0f172a", borderTopColor: "#1f2937" }, tabBarActiveTintColor: "#f59e0b", tabBarInactiveTintColor: "#94a3b8" }}>
      <Tabs.Screen name="scan" options={{ title: "Scansione" }} />
      <Tabs.Screen name="archive" options={{ title: "Archivio" }} />
      <Tabs.Screen name="decks" options={{ title: "Mazzi" }} />
    </Tabs>
  );
}
