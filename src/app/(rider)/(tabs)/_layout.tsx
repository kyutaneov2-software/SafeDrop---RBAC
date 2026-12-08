// src/app/(rider)/(tabs)/_layout.tsx
import { Tabs } from "expo-router";
import { Pressable, Text } from "react-native";
import { supabase } from "@/lib/supabase";

export default function TabsLayout() {
    return (
        <Tabs
            screenOptions={{
                headerShown: true,
                headerRight: () => (
                    <Pressable
                        onPress={() => supabase.auth.signOut()}
                        style={{ paddingHorizontal: 16, paddingVertical: 8 }}
                        hitSlop={8}
                    >
                        <Text
                            style={{
                                color: "#ef4444",
                                fontWeight: "600",
                                fontSize: 15,
                            }}
                        >
                            Sign out
                        </Text>
                    </Pressable>
                ),
            }}
        >
            <Tabs.Screen name="pool" options={{ title: "Pool" }} />
            <Tabs.Screen name="assigned" options={{ title: "Assigned" }} />
        </Tabs>
    );
}
