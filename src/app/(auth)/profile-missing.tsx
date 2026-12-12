/**
 * FILE: src/app/(auth)/profile-missing.tsx
 *
 * DESCRIPTION:
 * A fallback error screen.
 *
 * RESPONSIBILITIES:
 * Shown when the user's auth account exists, but the `public.profiles`
 * record could not be found (usually due to a database trigger failure
 * during sign-up). Gives the user a way to sign out and try again.
 */
import { View, Text, StyleSheet } from "react-native";
import { AlertTriangle } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { supabase } from "@/lib/supabase";
import { Colors, Spacing, Typography } from "@/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ProfileMissingScreen() {
    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.container}>
                <View style={styles.iconContainer}>
                    <AlertTriangle size={64} color={Colors.danger} />
                </View>

                <Text style={styles.title}>Account Issue</Text>
                <Text style={styles.body}>
                    We couldn't find your profile data. This usually happens if
                    the database trigger failed during sign-up.
                    {"\n\n"}
                    Please sign out and try creating a new account, or contact
                    support.
                </Text>

                <Button
                    title="Sign Out"
                    variant="outline"
                    onPress={() => supabase.auth.signOut()}
                    style={{ marginTop: Spacing.xl, width: "100%" }}
                />
            </View>
        </SafeAreaView>
    );
}

// ---------------------------------------------------------
// SECTION: Styles
// ---------------------------------------------------------
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: Colors.background },
    container: {
        flex: 1,
        padding: Spacing.xl,
        justifyContent: "center",
        alignItems: "center",
    },
    iconContainer: { marginBottom: Spacing.lg },
    title: { ...Typography.h2, textAlign: "center", marginBottom: Spacing.md },
    body: {
        ...Typography.body,
        textAlign: "center",
        color: Colors.textMuted,
        lineHeight: 24,
    },
});
