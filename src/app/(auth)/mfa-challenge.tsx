/**
 * FILE: src/app/(auth)/mfa-challenge.tsx
 *
 * DESCRIPTION:
 * The TOTP verification screen for returning users.
 *
 * RESPONSIBILITIES:
 * 1. Fetches the user's verified MFA factor.
 * 2. Prompts for the 6-digit code.
 * 3. Validates the code to elevate the session to AAL2.
 *
 * KEY IMPLEMENTATIONS:
 * - Error Handling: If the factor lookup fails (e.g., network error),
 *   it shows a "Try Again" button rather than assuming the user isn't enrolled.
 * - useRef guard: Prevents overlapping network requests when the screen mounts.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
    View,
    Text,
    StyleSheet,
    ActivityIndicator,
    Alert,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { ShieldCheck } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Colors, Spacing, Typography } from "@/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";

export default function MfaChallengeScreen() {
    // ---------------------------------------------------------
    // SECTION 1: State Management
    // ---------------------------------------------------------
    const router = useRouter();
    const [factorId, setFactorId] = useState<string | null>(null);
    const [code, setCode] = useState("");
    const [busy, setBusy] = useState(true);
    const [failed, setFailed] = useState(false);
    const [verifying, setVerifying] = useState(false);

    // Guard against overlapping fetches
    const loading = useRef(false);

    // ---------------------------------------------------------
    // SECTION 2: Factor Fetching Logic
    // ---------------------------------------------------------
    const loadFactor = useCallback(async () => {
        if (loading.current) return;
        loading.current = true;
        setBusy(true);
        setFailed(false);

        try {
            const { data, error } = await supabase.auth.mfa.listFactors();
            if (error) throw error;

            const verified = (data?.all ?? []).find(
                (f) => f.factor_type === "totp" && f.status === "verified",
            );

            if (!verified) {
                // Lookup succeeded and there really is no verified factor.
                // Redirect to enrollment.
                router.replace("/(auth)/mfa-enroll");
                return;
            }
            setFactorId(verified.id);
        } catch (e: any) {
            // Distinguish between "no factor" and "network error"
            console.warn("mfa-challenge: factor lookup failed", e?.message);
            setFailed(true);
        } finally {
            loading.current = false;
            setBusy(false);
        }
    }, [router]);

    useEffect(() => {
        loadFactor();
    }, [loadFactor]);

    // ---------------------------------------------------------
    // SECTION 3: Verification Logic
    // ---------------------------------------------------------
    async function handleVerify() {
        if (!factorId || code.length !== 6) return;
        setVerifying(true);

        const { error } = await supabase.auth.mfa.challengeAndVerify({
            factorId,
            code,
        });

        setVerifying(false);
        if (error) {
            Alert.alert("Invalid code", "Check the code and try again.");
            setCode("");
        }
        // On success, the auth listener refreshes aal -> aal2 and the
        // root layout redirects to the right home screen.
    }

    // ---------------------------------------------------------
    // SECTION 4: Render UI (Loading and Error States)
    // ---------------------------------------------------------
    if (busy) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    if (failed || !factorId) {
        return (
            <View style={styles.center}>
                <Text style={styles.errorText}>
                    Could not load your authenticator.
                </Text>
                <Button title="Try Again" onPress={loadFactor} />
                <Button
                    title="Sign Out"
                    variant="ghost"
                    onPress={() => supabase.auth.signOut()}
                />
            </View>
        );
    }

    // ---------------------------------------------------------
    // SECTION 5: Render UI (Verification Form)
    // ---------------------------------------------------------
    return (
        <SafeAreaView style={styles.safeArea}>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={styles.flex}
            >
                <ScrollView
                    contentContainerStyle={styles.container}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.iconContainer}>
                        <ShieldCheck size={48} color={Colors.primary} />
                    </View>

                    <Text style={styles.title}>Two-factor check</Text>
                    <Text style={styles.subtitle}>
                        Enter the 6-digit code from your authenticator app.
                    </Text>

                    <Input
                        placeholder="000000"
                        keyboardType="number-pad"
                        maxLength={6}
                        value={code}
                        onChangeText={(t) => setCode(t.replace(/\D/g, ""))}
                        style={styles.otpInput}
                    />

                    <Button
                        title="Verify"
                        onPress={handleVerify}
                        loading={verifying}
                        disabled={code.length !== 6}
                        style={{ marginTop: Spacing.md, width: "100%" }}
                    />

                    <Button
                        title="Sign Out"
                        variant="ghost"
                        onPress={() => supabase.auth.signOut()}
                        style={{ marginTop: Spacing.sm, width: "100%" }}
                    />
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

// ---------------------------------------------------------
// SECTION 6: Styles
// ---------------------------------------------------------
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: Colors.background },
    flex: { flex: 1 },
    container: {
        flexGrow: 1,
        padding: Spacing.lg,
        alignItems: "center",
        justifyContent: "center",
    },
    center: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: Spacing.md,
        backgroundColor: Colors.background,
    },
    errorText: { ...Typography.body, color: Colors.danger },
    iconContainer: { marginBottom: Spacing.md },
    title: { ...Typography.h2, textAlign: "center", marginBottom: Spacing.xs },
    subtitle: {
        ...Typography.body,
        color: Colors.textMuted,
        textAlign: "center",
        marginBottom: Spacing.lg,
    },
    otpInput: {
        textAlign: "center",
        fontSize: 28,
        letterSpacing: 12,
        fontWeight: "600",
        color: Colors.primary,
        width: "100%",
    },
});
