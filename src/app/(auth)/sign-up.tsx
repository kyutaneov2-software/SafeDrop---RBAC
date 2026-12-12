/**
 * FILE: src/app/(auth)/sign-up.tsx
 *
 * DESCRIPTION:
 * Registration screen for new users.
 *
 * RESPONSIBILITIES:
 * Collects user details, allows role selection (Customer or Rider),
 * and passes metadata to Supabase so the database trigger can create
 * the corresponding profile row.
 */
import { useState } from "react";
import {
    View,
    Text,
    StyleSheet,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Pressable,
} from "react-native";
import { Link, useRouter } from "expo-router";
import { Mail, Lock, User, ShieldCheck } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Colors, Spacing, Typography, Shadows } from "@/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SignUpScreen() {
    // ---------------------------------------------------------
    // SECTION 1: State Management
    // ---------------------------------------------------------
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [displayName, setDisplayName] = useState("");
    const [role, setRole] = useState<"customer" | "rider">("customer");
    const [busy, setBusy] = useState(false);

    // ---------------------------------------------------------
    // SECTION 2: Registration Logic
    // ---------------------------------------------------------
    async function handleSignUp() {
        if (!email || !password) return;
        setBusy(true);

        // We pass `role` and `display_name` in the `data` object.
        // Supabase saves this to `raw_user_meta_data`, which a Postgres
        // trigger reads to auto-create the public.profiles record.
        const { error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    role,
                    display_name: displayName || email.split("@")[0],
                },
            },
        });

        setBusy(false);
        if (error) {
            Alert.alert("Sign up failed", error.message);
            return;
        }

        // Handle email confirmation logic
        const {
            data: { session },
        } = await supabase.auth.getSession();
        if (!session) {
            Alert.alert(
                "Check your email",
                "Confirm your address, then sign in.",
            );
            router.replace("/(auth)/sign-in");
        }
        // If session exists (email confirmation disabled), the RootLayout
        // will automatically handle the redirect to MFA enrollment.
    }

    // ---------------------------------------------------------
    // SECTION 3: Render UI
    // ---------------------------------------------------------
    return (
        <SafeAreaView style={styles.safeArea}>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={styles.container}
            >
                <ScrollView contentContainerStyle={styles.scroll}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Create Account</Text>
                        <Text style={styles.subtitle}>
                            Join SafeDrop to secure your deliveries.
                        </Text>
                    </View>

                    <View style={styles.form}>
                        <Input
                            icon={<User size={20} color={Colors.textMuted} />}
                            placeholder="Display name"
                            value={displayName}
                            onChangeText={setDisplayName}
                        />
                        <Input
                            icon={<Mail size={20} color={Colors.textMuted} />}
                            placeholder="Email address"
                            autoCapitalize="none"
                            keyboardType="email-address"
                            value={email}
                            onChangeText={setEmail}
                        />
                        <Input
                            icon={<Lock size={20} color={Colors.textMuted} />}
                            placeholder="Password"
                            isPassword
                            value={password}
                            onChangeText={setPassword}
                        />

                        <Text style={styles.roleLabel}>I am a...</Text>
                        <View style={styles.roleContainer}>
                            {/* Role Selection: Customer */}
                            <Pressable
                                onPress={() => setRole("customer")}
                                style={[
                                    styles.roleCard,
                                    role === "customer" &&
                                        styles.roleCardActive,
                                ]}
                            >
                                <ShieldCheck
                                    size={24}
                                    color={
                                        role === "customer"
                                            ? Colors.primary
                                            : Colors.textMuted
                                    }
                                />
                                <Text
                                    style={[
                                        styles.roleText,
                                        role === "customer" &&
                                            styles.roleTextActive,
                                    ]}
                                >
                                    Customer
                                </Text>
                            </Pressable>

                            {/* Role Selection: Rider */}
                            <Pressable
                                onPress={() => setRole("rider")}
                                style={[
                                    styles.roleCard,
                                    role === "rider" && styles.roleCardActive,
                                ]}
                            >
                                <User
                                    size={24}
                                    color={
                                        role === "rider"
                                            ? Colors.primary
                                            : Colors.textMuted
                                    }
                                />
                                <Text
                                    style={[
                                        styles.roleText,
                                        role === "rider" &&
                                            styles.roleTextActive,
                                    ]}
                                >
                                    Rider
                                </Text>
                            </Pressable>
                        </View>

                        <Button
                            title="Create Account"
                            onPress={handleSignUp}
                            loading={busy}
                            style={{ marginTop: Spacing.lg }}
                        />
                    </View>

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>
                            Already have an account?{" "}
                        </Text>
                        <Link href="/(auth)/sign-in" style={styles.linkText}>
                            Sign in
                        </Link>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

// ---------------------------------------------------------
// SECTION 4: Styles
// ---------------------------------------------------------
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: Colors.background },
    container: { flex: 1 },
    scroll: { flexGrow: 1, padding: Spacing.lg, justifyContent: "center" },
    header: { marginBottom: Spacing.xl },
    title: { ...Typography.h1 },
    subtitle: {
        ...Typography.body,
        color: Colors.textMuted,
        marginTop: Spacing.xs,
    },
    form: { width: "100%" },
    roleLabel: {
        ...Typography.bodyBold,
        marginTop: Spacing.sm,
        marginBottom: Spacing.sm,
    },
    roleContainer: { flexDirection: "row", gap: Spacing.md },
    roleCard: {
        flex: 1,
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 12,
        padding: Spacing.md,
        alignItems: "center",
        gap: Spacing.sm,
        ...Shadows.sm,
    },
    roleCardActive: {
        borderColor: Colors.primary,
        backgroundColor: Colors.primaryLight,
    },
    roleText: { ...Typography.bodyBold, color: Colors.textMuted },
    roleTextActive: { color: Colors.primary },
    footer: {
        flexDirection: "row",
        justifyContent: "center",
        marginTop: Spacing.xl,
    },
    footerText: { ...Typography.body, color: Colors.textMuted },
    linkText: { ...Typography.bodyBold, color: Colors.primary },
});
