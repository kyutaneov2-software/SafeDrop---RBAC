// src/app/(customer)/(tabs)/_layout.tsx
import { Tabs } from "expo-router";
import { Pressable, Text } from "react-native";
import { supabase } from "@/lib/supabase";

export default function CustomerTabsLayout() {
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
            <Tabs.Screen name="home" options={{ title: "Home" }} />
            <Tabs.Screen name="parcels/index" options={{ title: "Parcels" }} />
            <Tabs.Screen
                name="subscription"
                options={{ title: "Subscription" }}
            />
        </Tabs>
    );
}
