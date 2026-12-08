/**
 * src/app/(rider)/(tabs)/_layout.tsx
 *
 * The bottom tab navigation for the Rider role.
 * Contains the Pool and Assigned screens.
 */
import { Tabs } from "expo-router";
import { Pressable } from "react-native";
import { Package, ListChecks, LogOut } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { Colors, Spacing } from "@/constants/theme";

export default function RiderTabsLayout() {
    return (
        <Tabs
            screenOptions={{
                headerShown: true,
                headerStyle: { backgroundColor: Colors.surface },
                headerTitleStyle: { fontWeight: "700", color: Colors.text },
                headerShadowVisible: false,
                headerRight: () => (
                    <Pressable
                        onPress={() => supabase.auth.signOut()}
                        style={{
                            paddingHorizontal: Spacing.md,
                            paddingVertical: Spacing.sm,
                        }}
                        hitSlop={8}
                    >
                        <LogOut size={20} color={Colors.danger} />
                    </Pressable>
                ),
                tabBarStyle: {
                    backgroundColor: Colors.surface,
                    borderTopColor: Colors.border,
                    height: 60,
                    paddingBottom: Spacing.sm,
                    paddingTop: Spacing.xs,
                },
                tabBarActiveTintColor: Colors.primary,
                tabBarInactiveTintColor: Colors.textMuted,
                tabBarLabelStyle: { fontSize: 12, fontWeight: "500" },
            }}
        >
            <Tabs.Screen
                name="pool"
                options={{
                    title: "Pool",
                    tabBarIcon: ({ color }) => (
                        <Package size={24} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="assigned"
                options={{
                    title: "Assigned",
                    tabBarIcon: ({ color }) => (
                        <ListChecks size={24} color={color} />
                    ),
                }}
            />
        </Tabs>
    );
}
