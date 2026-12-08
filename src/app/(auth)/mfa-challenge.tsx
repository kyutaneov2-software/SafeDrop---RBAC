// src/app/(auth)/mfa-challenge.tsx
import { useEffect, useState } from "react";
import {
    View,
    Text,
    TextInput,
    Pressable,
    StyleSheet,
    ActivityIndicator,
    Alert,
} from "react-native";
import { supabase } from "@/lib/supabase";

export default function MfaChallengeScreen() {
    const [factorId, setFactorId] = useState<string | null>(null);
    const [code, setCode] = useState("");
    const [loading, setLoading] = useState(true);
    const [verifying, setVerifying] = useState(false);

    useEffect(() => {
        (async () => {
            const { data, error } = await supabase.auth.mfa.listFactors();
            if (error) {
                Alert.alert("Error", error.message);
                setLoading(false);
                return;
            }
            // data.totp contains verified TOTP factors only
            const verified = data?.totp?.[0];
            if (!verified) {
                // Shouldn't happen — guard routed us here based on nextAal === 'aal2'.
                // If it does, sign out so the user can re-enroll.
                await supabase.auth.signOut();
                return;
            }
            setFactorId(verified.id);
            setLoading(false);
        })();
    }, []);

    async function handleVerify() {
        if (!factorId || code.length !== 6) return;
        setVerifying(true);
        const { error } = await supabase.auth.mfa.challengeAndVerify({
            factorId,
            code,
        });
        setVerifying(false);
        if (error) {
            Alert.alert("Invalid code", "That code didn't work. Try again.");
            setCode("");
            return;
        }
        // Success — guard routes away automatically.
    }

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Two-factor authentication</Text>
            <Text style={styles.subtitle}>
                Open your authenticator app and enter the 6-digit code for
                SafeDrop.
            </Text>

            <TextInput
                style={styles.input}
                placeholder="123456"
                keyboardType="number-pad"
                maxLength={6}
                value={code}
                onChangeText={(t) => setCode(t.replace(/\D/g, ""))}
                autoFocus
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
                    <Text style={styles.buttonText}>Verify</Text>
                )}
            </Pressable>

            <Pressable
                onPress={() => supabase.auth.signOut()}
                style={styles.cancel}
            >
                <Text style={styles.cancelText}>Use a different account</Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 24, justifyContent: "center", gap: 12 },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    title: { fontSize: 24, fontWeight: "700", textAlign: "center" },
    subtitle: {
        fontSize: 15,
        color: "#555",
        textAlign: "center",
        marginBottom: 16,
        lineHeight: 21,
    },
    input: {
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 8,
        padding: 14,
        fontSize: 22,
        letterSpacing: 8,
        textAlign: "center",
    },
    button: {
        backgroundColor: "#0ea5e9",
        padding: 14,
        borderRadius: 8,
        alignItems: "center",
        marginTop: 8,
    },
    buttonDisabled: { opacity: 0.5 },
    buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
    cancel: { marginTop: 16, padding: 8, alignItems: "center" },
    cancelText: { color: "#ef4444", fontSize: 14 },
});
