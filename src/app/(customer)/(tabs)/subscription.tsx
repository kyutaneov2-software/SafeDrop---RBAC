import { useState, useEffect } from "react";
import {
    View,
    Text,
    Pressable,
    StyleSheet,
    ActivityIndicator,
    Alert,
} from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { supabase } from "@/lib/supabase";

export default function SubscriptionTab() {
    const [loading, setLoading] = useState(false);
    const [subStatus, setSubStatus] = useState<string>("loading");

    useEffect(() => {
        checkSub();
    }, []);

    async function checkSub() {
        const {
            data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;
        const { data } = await supabase
            .from("subscriptions")
            .select("status")
            .eq("customer_id", user.id)
            .maybeSingle();
        setSubStatus(data?.status || "inactive");
    }

    async function handleSubscribe() {
        setLoading(true);
        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) throw new Error("Not logged in");

            const returnUrl = Linking.createURL("/");

            // Call our Edge Function
            const { data, error } = await supabase.functions.invoke(
                "create-checkout",
                {
                    body: {
                        priceId: "price_1UkQMZPdc3Ws5CfuLahJvZOG",
                        customerId: user.id,
                        email: user.email,
                        successUrl: returnUrl,
                        cancelUrl: returnUrl,
                    },
                },
            );

            if (error) throw error;

            // Open Stripe Checkout
            await WebBrowser.openBrowserAsync(data.url);

            // Refresh status when they return
            checkSub();
        } catch (e: any) {
            Alert.alert("Checkout Failed", e.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>SafeDrop Subscription</Text>

            <View style={styles.statusBox}>
                <Text style={styles.statusLabel}>Current Status:</Text>
                <Text
                    style={[
                        styles.statusValue,
                        subStatus === "active" && { color: "#22c55e" },
                    ]}
                >
                    {subStatus.toUpperCase()}
                </Text>
            </View>

            {subStatus !== "active" ? (
                <>
                    <Text style={styles.body}>
                        An active subscription is required to create new
                        delivery slots.
                    </Text>
                    <Pressable
                        style={styles.button}
                        onPress={handleSubscribe}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.buttonText}>
                                Subscribe for $5/mo
                            </Text>
                        )}
                    </Pressable>
                </>
            ) : (
                <Text style={styles.body}>
                    Thank you! Your subscription is active. You can now create
                    parcels from the Home tab.
                </Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 24, justifyContent: "center", gap: 16 },
    title: { fontSize: 24, fontWeight: "700", textAlign: "center" },
    statusBox: {
        flexDirection: "row",
        justifyContent: "center",
        gap: 8,
        padding: 16,
        backgroundColor: "#f3f4f6",
        borderRadius: 12,
    },
    statusLabel: { fontSize: 16, fontWeight: "500" },
    statusValue: { fontSize: 16, fontWeight: "700", color: "#ef4444" },
    body: { fontSize: 15, textAlign: "center", color: "#555", lineHeight: 22 },
    button: {
        backgroundColor: "#0ea5e9",
        padding: 16,
        borderRadius: 8,
        alignItems: "center",
    },
    buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
