/**
 * src/app/(customer)/(tabs)/_layout.tsx
 *
 * The navigation layout for the Customer role.
 * Uses a clean bottom tab bar with SVG icons and a custom header.
 */
import { Tabs } from "expo-router";
import { Pressable } from "react-native";
import { Home, Package, CreditCard, LogOut } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { Colors, Spacing } from "@/constants/theme";

export default function CustomerTabsLayout() {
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
                name="home"
                options={{
                    title: "Home",
                    tabBarIcon: ({ color }) => <Home size={24} color={color} />,
                }}
            />
            <Tabs.Screen
                name="parcels/index"
                options={{
                    title: "Parcels",
                    tabBarIcon: ({ color }) => (
                        <Package size={24} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="subscription"
                options={{
                    title: "Billing",
                    tabBarIcon: ({ color }) => (
                        <CreditCard size={24} color={color} />
                    ),
                }}
            />
        </Tabs>
    );
}
