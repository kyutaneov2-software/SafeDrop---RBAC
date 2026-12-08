// src/app/(customer)/home.tsx
import { useCallback, useState } from "react";
import {
    View,
    Text,
    ScrollView,
    TextInput,
    Pressable,
    Switch,
    StyleSheet,
    ActivityIndicator,
    Alert,
} from "react-native";
import { useFocusEffect } from "expo-router";
import {
    getLockerStatus,
    listCustomerParcels,
    createExpectedParcel,
    CustomerParcel,
} from "@/lib/parcels";
import { supabase } from "@/lib/supabase";

export default function CustomerHome() {
    const [locker, setLocker] =
        useState<Awaited<ReturnType<typeof getLockerStatus>>>(null);
    const [parcels, setParcels] = useState<CustomerParcel[]>([]);
    const [loading, setLoading] = useState(true);

    // form
    const [description, setDescription] = useState("");
    const [makePublic, setMakePublic] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const load = useCallback(async () => {
        try {
            const [l, p] = await Promise.all([
                getLockerStatus(),
                listCustomerParcels(),
            ]);
            setLocker(l);
            setParcels(p);
        } catch (e: any) {
            Alert.alert("Could not load data", e?.message ?? "Unknown error");
        } finally {
            setLoading(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            load();
        }, [load]),
    );

    async function handleExpect() {
        if (!description.trim()) {
            Alert.alert("Add a description", 'e.g. "Shoes from Shopee"');
            return;
        }
        setSubmitting(true);
        try {
            const created = await createExpectedParcel({
                description: description.trim(),
                expectedDate: null,
                makePublic,
            });
            Alert.alert(
                makePublic ? "Posted to rider pool" : "Private delivery code",
                `Delivery code: ${created.delivery_code}\n\n` +
                    (makePublic
                        ? "Any rider can claim it from the Pool tab."
                        : "Share this code with your rider to claim it."),
            );
            setDescription("");
            load();
        } catch (e: any) {
            Alert.alert(
                "Could not create parcel",
                e?.message ?? "Unknown error",
            );
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator />
            </View>
        );
    }

    const incoming = parcels.filter((p) =>
        ["pool_open", "assigned", "in_transit"].includes(p.status),
    );
    const readyToRetrieve = parcels.filter((p) => p.status === "delivered");

    return (
        <ScrollView contentContainerStyle={styles.container}>
            {/* Locker status card */}
            <View style={styles.card}>
                <View style={styles.row}>
                    <Text style={styles.cardLabel}>Your locker</Text>
                    <View
                        style={[
                            styles.dot,
                            {
                                backgroundColor: locker?.is_online
                                    ? "#22c55e"
                                    : "#ef4444",
                            },
                        ]}
                    />
                </View>
                <Text style={styles.lockerLine}>
                    {locker
                        ? `${locker.is_online ? "Online" : "Offline"} • ${locker.device_id}`
                        : "No locker assigned"}
                </Text>
                {locker?.last_heartbeat && (
                    <Text style={styles.muted}>
                        Last seen:{" "}
                        {new Date(locker.last_heartbeat).toLocaleTimeString()}
                    </Text>
                )}
            </View>

            {/* Ready to retrieve banner */}
            {readyToRetrieve.length > 0 && (
                <View style={[styles.card, styles.alertCard]}>
                    <Text style={styles.alertTitle}>
                        📦 {readyToRetrieve.length} parcel
                        {readyToRetrieve.length > 1 ? "s" : ""} waiting
                    </Text>
                    <Text style={styles.muted}>
                        Open the locker from Parcels tab to retrieve.
                    </Text>
                </View>
            )}

            {/* Expect a parcel form */}
            <View style={styles.card}>
                <Text style={styles.cardLabel}>Expect a parcel</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Description (e.g. Shoes from Shopee)"
                    value={description}
                    onChangeText={setDescription}
                />
                <View style={styles.switchRow}>
                    <Text style={styles.switchLabel}>Post to rider pool</Text>
                    <Switch value={makePublic} onValueChange={setMakePublic} />
                </View>
                <Text style={styles.hint}>
                    {makePublic
                        ? "Any available rider can claim this parcel."
                        : "You'll get a private delivery code to share with your rider."}
                </Text>
                <Pressable
                    style={[styles.button, submitting && styles.disabled]}
                    onPress={handleExpect}
                    disabled={submitting}
                >
                    {submitting ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.buttonText}>
                            Create delivery slot
                        </Text>
                    )}
                </Pressable>
            </View>

            {/* Incoming summary */}
            <View style={styles.card}>
                <Text style={styles.cardLabel}>Incoming</Text>
                <Text style={styles.muted}>
                    {incoming.length === 0
                        ? "Nothing on the way."
                        : `${incoming.length} parcel(s) in transit.`}
                </Text>
            </View>

            <Pressable
                style={styles.signOut}
                onPress={() => supabase.auth.signOut()}
            >
                <Text style={styles.signOutText}>Sign out</Text>
            </Pressable>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    container: { padding: 16, gap: 12 },
    card: {
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#e5e5e5",
        backgroundColor: "#fff",
        gap: 8,
    },
    alertCard: { borderColor: "#0ea5e9", backgroundColor: "#eff6ff" },
    alertTitle: { fontSize: 16, fontWeight: "700", color: "#0c4a6e" },
    cardLabel: {
        fontSize: 13,
        fontWeight: "600",
        color: "#666",
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    row: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    dot: { width: 10, height: 10, borderRadius: 5 },
    lockerLine: { fontSize: 16, fontWeight: "600" },
    muted: { fontSize: 13, color: "#666" },
    input: {
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 8,
        padding: 12,
        fontSize: 15,
    },
    switchRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    switchLabel: { fontSize: 14, fontWeight: "500" },
    hint: { fontSize: 12, color: "#666" },
    button: {
        backgroundColor: "#0ea5e9",
        padding: 14,
        borderRadius: 8,
        alignItems: "center",
        marginTop: 4,
    },
    buttonText: { color: "#fff", fontWeight: "600" },
    disabled: { opacity: 0.6 },
    signOut: { padding: 12, alignItems: "center", marginTop: 8 },
    signOutText: { color: "#ef4444", fontWeight: "500" },
});
