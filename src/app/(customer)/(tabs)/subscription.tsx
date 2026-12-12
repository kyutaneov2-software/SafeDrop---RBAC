/**
 * FILE: src/app/(customer)/(tabs)/subscription.tsx
 *
 * DESCRIPTION:
 * Manages the user's Stripe Subscription.
 *
 * RESPONSIBILITIES:
 * 1. Fetches the current subscription status from the database.
 * 2. Opens a Stripe Checkout session in a secure web browser.
 * 3. Updates the UI based on the webhook's database updates.
 */
import { useState, useCallback } from "react";
import { View, Text, StyleSheet, ActivityIndicator, Alert } from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { useFocusEffect } from "expo-router";
import { CreditCard, CheckCircle } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Colors, Spacing, Typography, Shadows } from "@/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SubscriptionTab() {
    // ---------------------------------------------------------
    // SECTION 1: State Management
    // ---------------------------------------------------------
    const [loading, setLoading] = useState(false);
    const [subStatus, setSubStatus] = useState<string>("loading");

    // ---------------------------------------------------------
    // SECTION 2: Data Fetching
    // ---------------------------------------------------------
    const checkSub = useCallback(async () => {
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
    }, []);

    // useFocusEffect ensures the status refreshes when the user returns
    // from the Stripe web browser.
    useFocusEffect(
        useCallback(() => {
            checkSub();
        }, [checkSub]),
    );

    // ---------------------------------------------------------
    // SECTION 3: Stripe Checkout Action
    // ---------------------------------------------------------
    async function handleSubscribe() {
        setLoading(true);
        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) throw new Error("Not logged in");

            // Return URL tells the browser where to redirect after payment
            const returnUrl = Linking.createURL("/");

            // Call our Supabase Edge Function to create the session
            const { data, error } = await supabase.functions.invoke(
                "create-checkout",
                {
                    body: {
                        priceId: "price_1UkQMZPdc3Ws5CfuLahJvZOG", // Stripe Price ID
                        customerId: user.id,
                        email: user.email,
                        successUrl: returnUrl,
                        cancelUrl: returnUrl,
                    },
                },
            );

            if (error) throw error;

            // Open Stripe Checkout in a secure in-app browser
            await WebBrowser.openBrowserAsync(data.url);

            // Refresh status when they return
            checkSub();
        } catch (e: any) {
            Alert.alert("Checkout Failed", e.message);
        } finally {
            setLoading(false);
        }
    }

    // ---------------------------------------------------------
    // SECTION 4: Render UI
    // ---------------------------------------------------------
    return (
        <SafeAreaView style={styles.safeArea} edges={["top"]}>
            <View style={styles.container}>
                <View style={styles.iconContainer}>
                    <CreditCard size={48} color={Colors.primary} />
                </View>

                <Text style={styles.title}>SafeDrop Subscription</Text>

                <View style={styles.statusBox}>
                    <Text style={styles.statusLabel}>Current Status:</Text>
                    <Text
                        style={[
                            styles.statusValue,
                            subStatus === "active" && { color: Colors.success },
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
                        <Button
                            title="Subscribe for $5/mo"
                            onPress={handleSubscribe}
                            loading={loading}
                            style={{ marginTop: Spacing.md, width: "100%" }}
                        />
                    </>
                ) : (
                    <View style={styles.successBox}>
                        <CheckCircle size={24} color={Colors.success} />
                        <Text style={styles.successText}>
                            Thank you! Your subscription is active. You can now
                            create parcels from the Home tab.
                        </Text>
                    </View>
                )}
            </View>
        </SafeAreaView>
    );
}

// ---------------------------------------------------------
// SECTION 5: Styles
// ---------------------------------------------------------
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: Colors.background },
    container: {
        flex: 1,
        padding: Spacing.lg,
        justifyContent: "center",
        alignItems: "center",
    },
    iconContainer: { marginBottom: Spacing.md },
    title: { ...Typography.h2, textAlign: "center", marginBottom: Spacing.xl },
    statusBox: {
        flexDirection: "row",
        justifyContent: "center",
        gap: Spacing.sm,
        padding: Spacing.md,
        backgroundColor: Colors.surface,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        width: "100%",
        marginBottom: Spacing.lg,
        ...Shadows.sm,
    },
    statusLabel: { ...Typography.bodyBold, color: Colors.textMuted },
    statusValue: { ...Typography.bodyBold, color: Colors.danger },
    body: {
        ...Typography.body,
        textAlign: "center",
        color: Colors.textMuted,
        lineHeight: 22,
        marginBottom: Spacing.sm,
    },
    successBox: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        backgroundColor: "#D1FAE5",
        padding: Spacing.md,
        borderRadius: 12,
        width: "100%",
    },
    successText: {
        ...Typography.body,
        color: "#065F46",
        flex: 1,
        lineHeight: 20,
    },
});
