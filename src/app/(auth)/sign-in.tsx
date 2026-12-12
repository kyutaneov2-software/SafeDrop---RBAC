/**
 * FILE: src/app/(auth)/sign-in.tsx
 *
 * DESCRIPTION:
 * The primary entry point for users to authenticate (AAL1).
 *
 * RESPONSIBILITIES:
 * Collects email and password, submits them to Supabase Auth, and
 * relies on the global RootLayout to handle routing upon success.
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
} from "react-native";
import { Link } from "expo-router";
import { Mail, Lock } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Colors, Spacing, Typography } from "@/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SignInScreen() {
    // ---------------------------------------------------------
    // SECTION 1: State Management
    // ---------------------------------------------------------
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);

    // ---------------------------------------------------------
    // SECTION 2: Authentication Logic
    // ---------------------------------------------------------
    async function handleSignIn() {
        if (!email || !password) return;

        setBusy(true);
        const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });
        setBusy(false);

        if (error) {
            Alert.alert("Sign in failed", error.message);
        }
        // On success, the Supabase SDK fires an auth state change event.
        // The RootLayout listens for this and automatically redirects the user.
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
                        <Text style={styles.logoText}>SafeDrop.</Text>
                        <Text style={styles.subtitle}>
                            Sign in to access your secure locker.
                        </Text>
                    </View>

                    <View style={styles.form}>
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

                        <Button
                            title="Sign In"
                            onPress={handleSignIn}
                            loading={busy}
                            style={{ marginTop: Spacing.md }}
                        />
                    </View>

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>
                            Don't have an account?{" "}
                        </Text>
                        <Link href="/(auth)/sign-up" style={styles.linkText}>
                            Sign up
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
    logoText: {
        fontSize: 40,
        fontWeight: "800",
        color: Colors.primary,
        letterSpacing: -1,
    },
    subtitle: {
        ...Typography.body,
        color: Colors.textMuted,
        marginTop: Spacing.xs,
    },
    form: { width: "100%" },
    footer: {
        flexDirection: "row",
        justifyContent: "center",
        marginTop: Spacing.xl,
    },
    footerText: { ...Typography.body, color: Colors.textMuted },
    linkText: { ...Typography.bodyBold, color: Colors.primary },
});
