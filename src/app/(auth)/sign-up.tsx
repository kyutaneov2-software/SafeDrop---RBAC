// src/app/(auth)/sign-up.tsx
import { useState } from "react";
import {
    View,
    Text,
    TextInput,
    Pressable,
    StyleSheet,
    ActivityIndicator,
    Alert,
} from "react-native";
import { Link, useRouter } from "expo-router";
import { supabase } from "@/lib/supabase";
import type { UserRole } from "@/types/safedrop";

export default function SignUpScreen() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [displayName, setDisplayName] = useState("");
    const [role, setRole] = useState<UserRole>("customer");
    const [busy, setBusy] = useState(false);

    async function handleSignUp() {
        if (!email || !password) return;
        setBusy(true);

        // Pass `role` and `display_name` in metadata — handle_new_user() trigger
        // reads them to create the profiles row with the right role.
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

        // Supabase may require email confirmation depending on project settings.
        // If "Confirm email" is ON in the dashboard, the session will be null here.
        const {
            data: { session },
        } = await supabase.auth.getSession();
        if (!session) {
            Alert.alert(
                "Check your email",
                "Confirm your address, then sign in to complete TOTP setup.",
            );
            router.replace("/(auth)/sign-in");
        }
        // Otherwise the root guard will route to mfa-enroll after the next event.
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Create SafeDrop account</Text>

            <TextInput
                style={styles.input}
                placeholder="Display name"
                value={displayName}
                onChangeText={setDisplayName}
            />
            <TextInput
                style={styles.input}
                placeholder="Email"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
            />
            <TextInput
                style={styles.input}
                placeholder="Password"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
            />

            <Text style={styles.label}>I'm a…</Text>
            <View style={styles.roleRow}>
                {(["customer", "rider"] as const).map((r) => (
                    <Pressable
                        key={r}
                        onPress={() => setRole(r)}
                        style={[
                            styles.roleChip,
                            role === r && styles.roleChipActive,
                        ]}
                    >
                        <Text
                            style={[
                                styles.roleText,
                                role === r && styles.roleTextActive,
                            ]}
                        >
                            {r === "customer" ? "Customer" : "Rider"}
                        </Text>
                    </Pressable>
                ))}
            </View>

            <Pressable
                style={styles.button}
                onPress={handleSignUp}
                disabled={busy}
            >
                {busy ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text style={styles.buttonText}>Sign Up</Text>
                )}
            </Pressable>

            <Link href="/(auth)/sign-in" style={styles.link}>
                Already have an account? Sign in
            </Link>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 24, justifyContent: "center", gap: 12 },
    title: {
        fontSize: 26,
        fontWeight: "700",
        textAlign: "center",
        marginBottom: 12,
    },
    input: {
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
    },
    label: { fontSize: 14, fontWeight: "600", marginTop: 4, color: "#333" },
    roleRow: { flexDirection: "row", gap: 8 },
    roleChip: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#ccc",
        alignItems: "center",
    },
    roleChipActive: { backgroundColor: "#0ea5e9", borderColor: "#0ea5e9" },
    roleText: { fontSize: 16, color: "#333" },
    roleTextActive: { color: "#fff", fontWeight: "600" },
    button: {
        backgroundColor: "#0ea5e9",
        padding: 14,
        borderRadius: 8,
        alignItems: "center",
        marginTop: 12,
    },
    buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
    link: { textAlign: "center", marginTop: 16, color: "#0ea5e9" },
});
