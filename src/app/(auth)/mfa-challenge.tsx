/**
 * src/app/(auth)/mfa-enroll.tsx
 *
 * First-time TOTP setup flow. Displays a QR code and allows the user
 * to manually enter the secret. Wrapped in KeyboardAvoidingView so
 * the input and button remain visible when the keyboard opens.
 */
import { useEffect, useState } from "react";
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
import QRCode from "react-native-qrcode-svg";
import { Smartphone, Key } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Colors, Spacing, Typography, Shadows } from "@/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";

type EnrollData = {
    factorId: string;
    secret: string;
    otpauthUri: string;
};

export default function MfaEnrollScreen() {
    const [enroll, setEnroll] = useState<EnrollData | null>(null);
    const [code, setCode] = useState("");
    const [busy, setBusy] = useState(true);
    const [verifying, setVerifying] = useState(false);

    useEffect(() => {
        (async () => {
            try {
                const { data: factors } = await supabase.auth.mfa.listFactors();
                const unverified = (factors?.all ?? []).filter(
                    (f) =>
                        f.factor_type === "totp" && f.status === "unverified",
                );
                for (const f of unverified) {
                    await supabase.auth.mfa.unenroll({ factorId: f.id });
                }

                const { data, error } = await supabase.auth.mfa.enroll({
                    factorType: "totp",
                    friendlyName: "SafeDrop",
                });
                if (error || !data) throw error ?? new Error("enroll failed");

                const {
                    data: { user },
                } = await supabase.auth.getUser();
                const email = user?.email ?? "user";
                const otpauthUri =
                    data.totp.uri ??
                    `otpauth://totp/SafeDrop:${encodeURIComponent(email)}?secret=${data.totp.secret}&issuer=SafeDrop`;

                setEnroll({
                    factorId: data.id,
                    secret: data.totp.secret,
                    otpauthUri,
                });
            } catch (e: any) {
                Alert.alert("Enrollment failed", e?.message ?? "Unknown error");
            } finally {
                setBusy(false);
            }
        })();
    }, []);

    async function handleVerify() {
        if (!enroll || code.length !== 6) return;
        setVerifying(true);
        const { error } = await supabase.auth.mfa.challengeAndVerify({
            factorId: enroll.factorId,
            code,
        });
        setVerifying(false);
        if (error) {
            Alert.alert("Invalid code", "Check the code and try again.");
            setCode("");
            return;
        }
    }

    if (busy) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={styles.loadingText}>Preparing setup...</Text>
            </View>
        );
    }

    if (!enroll) {
        return (
            <View style={styles.center}>
                <Text style={styles.errorText}>
                    Could not start enrollment.
                </Text>
                <Button
                    title="Sign Out"
                    onPress={() => supabase.auth.signOut()}
                />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.safeArea}>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={styles.container}
            >
                <ScrollView
                    contentContainerStyle={styles.container}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.iconContainer}>
                        <Smartphone size={48} color={Colors.primary} />
                    </View>

                    <Text style={styles.title}>Secure your account</Text>
                    <Text style={styles.subtitle}>
                        Scan this QR code with Google Authenticator, Authy, or
                        any TOTP app.
                    </Text>

                    <View style={styles.qrCard}>
                        <QRCode value={enroll.otpauthUri} size={200} />
                    </View>

                    <View style={styles.secretContainer}>
                        <Key size={16} color={Colors.textMuted} />
                        <Text style={styles.secretLabel}>Manual Entry:</Text>
                    </View>
                    <Text selectable style={styles.secretText}>
                        {enroll.secret}
                    </Text>

                    <Text style={styles.inputLabel}>
                        Enter the 6-digit code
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
                        title="Verify & Continue"
                        onPress={handleVerify}
                        loading={verifying}
                        disabled={code.length !== 6}
                        style={{ marginTop: Spacing.md, width: "100%" }}
                    />

                    <Button
                        title="Cancel (Sign Out)"
                        variant="ghost"
                        onPress={() => supabase.auth.signOut()}
                        style={{ marginTop: Spacing.sm, width: "100%" }}
                    />
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: Colors.background },
    container: { flexGrow: 1, padding: Spacing.lg, alignItems: "center" },
    center: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: Spacing.md,
        backgroundColor: Colors.background,
    },
    loadingText: {
        ...Typography.body,
        color: Colors.textMuted,
        marginTop: Spacing.sm,
    },
    errorText: {
        ...Typography.body,
        color: Colors.danger,
        marginBottom: Spacing.md,
    },
    iconContainer: { marginTop: Spacing.xl, marginBottom: Spacing.md },
    title: { ...Typography.h2, textAlign: "center", marginBottom: Spacing.xs },
    subtitle: {
        ...Typography.body,
        color: Colors.textMuted,
        textAlign: "center",
        marginBottom: Spacing.lg,
    },
    qrCard: {
        padding: Spacing.lg,
        backgroundColor: Colors.surface,
        borderRadius: 16,
        marginBottom: Spacing.lg,
        ...Shadows.md,
    },
    secretContainer: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.xs,
        marginBottom: Spacing.xs,
    },
    secretLabel: { ...Typography.caption, fontWeight: "600" },
    secretText: {
        fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
        fontSize: 14,
        backgroundColor: Colors.inputBackground,
        padding: Spacing.md,
        borderRadius: 8,
        color: Colors.text,
        letterSpacing: 1,
        marginBottom: Spacing.lg,
        width: "100%",
        textAlign: "center",
    },
    inputLabel: {
        ...Typography.bodyBold,
        alignSelf: "flex-start",
        marginBottom: Spacing.sm,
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
