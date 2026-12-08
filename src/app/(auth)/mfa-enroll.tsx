// src/app/(auth)/mfa-enroll.tsx
import { useEffect, useState } from "react";
import {
    View,
    Text,
    TextInput,
    Pressable,
    StyleSheet,
    ActivityIndicator,
    Alert,
    ScrollView,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import { supabase } from "@/lib/supabase";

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
                // Clean up any unverified factors from a previous aborted attempt.
                // Without this, mfa.enroll() fails with "factor already exists".
                const { data: factors } = await supabase.auth.mfa.listFactors();
                const unverified = (factors?.all ?? []).filter(
                    (f) =>
                        f.factor_type === "totp" && f.status === "unverified",
                );
                for (const f of unverified) {
                    await supabase.auth.mfa.unenroll({ factorId: f.id });
                }

                // Enroll a fresh TOTP factor
                const { data, error } = await supabase.auth.mfa.enroll({
                    factorType: "totp",
                    friendlyName: "SafeDrop",
                });
                if (error || !data) throw error ?? new Error("enroll failed");

                const {
                    data: { user },
                } = await supabase.auth.getUser();
                const email = user?.email ?? "user";

                // Prefer Supabase's otpauth URI; construct it if missing.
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
            Alert.alert(
                "Invalid code",
                "Check the 6-digit code in your authenticator app and try again.",
            );
            setCode("");
            return;
        }
        // Success — onAuthStateChange fires, useAuth refreshes, guard routes to role group.
    }

    if (busy) {
        return (
            <View style={styles.center}>
                <ActivityIndicator />
                <Text style={styles.centerText}>
                    Preparing authenticator setup…
                </Text>
            </View>
        );
    }

    if (!enroll) {
        return (
            <View style={styles.center}>
                <Text>
                    Could not start enrollment. Please sign out and try again.
                </Text>
            </View>
        );
    }

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Text style={styles.title}>Secure your account</Text>
            <Text style={styles.subtitle}>
                Scan this QR code with Google Authenticator, Authy, or any TOTP
                app.
            </Text>

            <View style={styles.qrBox}>
                <QRCode value={enroll.otpauthUri} size={220} />
            </View>

            <Text style={styles.helpText}>
                Can't scan? Enter this secret manually:
            </Text>
            <Text selectable style={styles.secret}>
                {enroll.secret}
            </Text>

            <Text style={styles.label}>
                Enter the 6-digit code from your app
            </Text>
            <TextInput
                style={styles.input}
                placeholder="123456"
                keyboardType="number-pad"
                maxLength={6}
                value={code}
                onChangeText={(t) => setCode(t.replace(/\D/g, ""))}
            />

            <Pressable
                style={[
                    styles.button,
                    (verifying || code.length !== 6) && styles.buttonDisabled,
                ]}
                onPress={handleVerify}
                disabled={verifying || code.length !== 6}
            >
                {verifying ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text style={styles.buttonText}>Verify & Continue</Text>
                )}
            </Pressable>

            <Pressable
                onPress={() => supabase.auth.signOut()}
                style={styles.cancel}
            >
                <Text style={styles.cancelText}>Cancel (sign out)</Text>
            </Pressable>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { padding: 24, paddingTop: 64, gap: 12, alignItems: "center" },
    center: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        padding: 24,
    },
    centerText: { color: "#666", marginTop: 8 },
    title: { fontSize: 26, fontWeight: "700", textAlign: "center" },
    subtitle: {
        fontSize: 15,
        color: "#555",
        textAlign: "center",
        marginBottom: 8,
        lineHeight: 21,
    },
    qrBox: {
        padding: 16,
        backgroundColor: "#fff",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#e5e5e5",
    },
    helpText: { fontSize: 13, color: "#666", marginTop: 8 },
    secret: {
        fontFamily: "monospace",
        fontSize: 14,
        backgroundColor: "#f3f4f6",
        padding: 10,
        borderRadius: 6,
        textAlign: "center",
        letterSpacing: 1,
    },
    label: {
        fontSize: 14,
        fontWeight: "600",
        alignSelf: "flex-start",
        marginTop: 8,
    },
    input: {
        width: "100%",
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 8,
        padding: 14,
        fontSize: 22,
        letterSpacing: 8,
        textAlign: "center",
    },
    button: {
        width: "100%",
        backgroundColor: "#0ea5e9",
        padding: 14,
        borderRadius: 8,
        alignItems: "center",
        marginTop: 8,
    },
    buttonDisabled: { opacity: 0.5 },
    buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
    cancel: { marginTop: 16, padding: 8 },
    cancelText: { color: "#ef4444", fontSize: 14 },
});
