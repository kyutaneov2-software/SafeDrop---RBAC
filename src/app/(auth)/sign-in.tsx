// src/app/(auth)/sign-in.tsx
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
import { Link } from "expo-router";
import { supabase } from "@/lib/supabase";

export default function SignInScreen() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);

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
            return;
        }
        // Root guard will react to the auth state change:
        //  - AAL2 pending → /(auth)/mfa-challenge
        //  - AAL2 done    → role group
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>SafeDrop</Text>
            <Text style={styles.subtitle}>Sign in to your account</Text>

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

            <Pressable
                style={styles.button}
                onPress={handleSignIn}
                disabled={busy}
            >
                {busy ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text style={styles.buttonText}>Sign In</Text>
                )}
            </Pressable>

            <Link href="/(auth)/sign-up" style={styles.link}>
                Don't have an account? Sign up
            </Link>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 24, justifyContent: "center", gap: 12 },
    title: {
        fontSize: 32,
        fontWeight: "700",
        textAlign: "center",
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 16,
        textAlign: "center",
        marginBottom: 24,
        color: "#666",
    },
    input: {
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
    },
    button: {
        backgroundColor: "#0ea5e9",
        padding: 14,
        borderRadius: 8,
        alignItems: "center",
        marginTop: 8,
    },
    buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
    link: { textAlign: "center", marginTop: 16, color: "#0ea5e9" },
});
