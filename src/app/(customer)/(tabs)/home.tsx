/**
 * FILE: src/app/(customer)/(tabs)/home.tsx
 *
 * DESCRIPTION:
 * The main dashboard for the Customer.
 *
 * RESPONSIBILITIES:
 * 1. Display the physical locker status (Online/Offline).
 * 2. Provide a form to create a new delivery slot (Public or Private).
 * 3. Show a summary of incoming and ready-to-retrieve parcels.
 */
import { useCallback, useState } from "react";
import {
    View,
    Text,
    ScrollView,
    StyleSheet,
    Alert,
    RefreshControl,
    Switch,
    ActivityIndicator,
} from "react-native";
import { useFocusEffect } from "expo-router";
import {
    Wifi,
    WifiOff,
    Package,
    PackageCheck,
    ShieldCheck,
} from "lucide-react-native";
import {
    getLockerStatus,
    listCustomerParcels,
    createExpectedParcel,
    CustomerParcel,
} from "@/lib/parcels";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Colors, Spacing, Typography, Shadows } from "@/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";

export default function CustomerHome() {
    // ---------------------------------------------------------
    // SECTION 1: State Management
    // ---------------------------------------------------------
    const [locker, setLocker] =
        useState<Awaited<ReturnType<typeof getLockerStatus>>>(null);
    const [parcels, setParcels] = useState<CustomerParcel[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Form state for creating a new parcel
    const [description, setDescription] = useState("");
    const [makePublic, setMakePublic] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // ---------------------------------------------------------
    // SECTION 2: Data Fetching
    // ---------------------------------------------------------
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
            setRefreshing(false);
        }
    }, []);

    // Refetch every time the user navigates to this tab
    useFocusEffect(
        useCallback(() => {
            load();
        }, [load]),
    );

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        load();
    }, [load]);

    // ---------------------------------------------------------
    // SECTION 3: Form Submission
    // ---------------------------------------------------------
    async function handleExpect() {
        if (!description.trim()) {
            Alert.alert(
                "Missing Info",
                'Please enter a description (e.g. "Shoes from Shopee").',
            );
            return;
        }
        setSubmitting(true);

        try {
            // Calls the Postgres RPC to create the parcel record
            const created = await createExpectedParcel({
                description: description.trim(),
                expectedDate: null,
                makePublic,
            });

            Alert.alert(
                makePublic ? "Added to Pool" : "Private Code Generated",
                makePublic
                    ? "Any available rider can now claim this parcel."
                    : `Share this code with your rider:\n\n${created.delivery_code}`,
            );

            setDescription("");
            load();
        } catch (e: any) {
            Alert.alert("Error", e?.message ?? "Could not create parcel");
        } finally {
            setSubmitting(false);
        }
    }

    // ---------------------------------------------------------
    // SECTION 4: Render Loading State
    // ---------------------------------------------------------
    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator color={Colors.primary} size="large" />
            </View>
        );
    }

    // Filter parcels for the UI summaries
    const incoming = parcels.filter((p) =>
        ["pool_open", "assigned", "in_transit"].includes(p.status),
    );
    const readyToRetrieve = parcels.filter((p) => p.status === "delivered");

    // ---------------------------------------------------------
    // SECTION 5: Render Main UI
    // ---------------------------------------------------------
    return (
        <SafeAreaView style={styles.safeArea} edges={["top"]}>
            <ScrollView
                contentContainerStyle={styles.container}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={Colors.primary}
                    />
                }
            >
                {/* Locker Status Card */}
                <View style={styles.card}>
                    <View style={styles.row}>
                        <View style={styles.row}>
                            <ShieldCheck size={20} color={Colors.primary} />
                            <Text style={styles.cardLabel}>Your Locker</Text>
                        </View>
                        <View
                            style={[
                                styles.badge,
                                {
                                    backgroundColor: locker?.is_online
                                        ? "#D1FAE5"
                                        : "#FEE2E2",
                                },
                            ]}
                        >
                            {locker?.is_online ? (
                                <Wifi size={14} color={Colors.success} />
                            ) : (
                                <WifiOff size={14} color={Colors.danger} />
                            )}
                            <Text
                                style={[
                                    styles.badgeText,
                                    {
                                        color: locker?.is_online
                                            ? Colors.success
                                            : Colors.danger,
                                    },
                                ]}
                            >
                                {locker?.is_online ? "Online" : "Offline"}
                            </Text>
                        </View>
                    </View>
                    <Text style={styles.lockerLine}>
                        {locker ? locker.device_id : "No locker assigned"}
                    </Text>

                    {/* Offline Warning Banner */}
                    {locker && !locker.is_online && (
                        <View style={styles.warningBanner}>
                            <Text style={styles.warningText}>
                                Locker is currently offline.
                            </Text>
                            <Text style={styles.warningSub}>
                                Please ensure it is plugged in. Riders cannot
                                drop off parcels.
                            </Text>
                        </View>
                    )}
                </View>

                {/* Ready to Retrieve Banner */}
                {readyToRetrieve.length > 0 && (
                    <View style={[styles.card, styles.alertCard]}>
                        <View style={styles.row}>
                            <PackageCheck size={24} color={Colors.primary} />
                            <Text style={styles.alertTitle}>
                                {readyToRetrieve.length} Parcel
                                {readyToRetrieve.length > 1 ? "s" : ""} Waiting
                            </Text>
                        </View>
                        <Text style={styles.muted}>
                            Open the locker from the Parcels tab to retrieve.
                        </Text>
                    </View>
                )}

                {/* Expect a Parcel Form */}
                <View style={styles.card}>
                    <Text style={styles.cardLabel}>Expect a Parcel</Text>
                    <Input
                        placeholder="Description (e.g. Shoes from Shopee)"
                        value={description}
                        onChangeText={setDescription}
                    />
                    <View style={styles.switchRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.switchLabel}>
                                Post to Public Pool
                            </Text>
                            <Text style={styles.hint}>
                                {makePublic
                                    ? "Any rider can claim it."
                                    : "Generate a private code."}
                            </Text>
                        </View>
                        <Switch
                            value={makePublic}
                            onValueChange={setMakePublic}
                            trackColor={{
                                true: Colors.primary,
                                false: Colors.border,
                            }}
                        />
                    </View>
                    <Button
                        title="Create Delivery Slot"
                        onPress={handleExpect}
                        loading={submitting}
                        style={{ marginTop: Spacing.sm }}
                    />
                </View>

                {/* Incoming Summary */}
                <View style={styles.card}>
                    <View style={styles.row}>
                        <View style={styles.row}>
                            <Package size={20} color={Colors.textMuted} />
                            <Text style={styles.cardLabel}>Incoming</Text>
                        </View>
                    </View>
                    <Text style={styles.muted}>
                        {incoming.length === 0
                            ? "Nothing on the way."
                            : `${incoming.length} parcel(s) in transit.`}
                    </Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

// ---------------------------------------------------------
// SECTION 6: Styles
// ---------------------------------------------------------
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: Colors.background },
    center: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: Colors.background,
    },
    container: { padding: Spacing.md, gap: Spacing.md },
    card: {
        padding: Spacing.md,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: Colors.surface,
        gap: Spacing.sm,
        ...Shadows.sm,
    },
    alertCard: {
        borderColor: Colors.primary,
        backgroundColor: Colors.primaryLight,
    },
    alertTitle: {
        ...Typography.h3,
        color: Colors.primaryDark,
        marginLeft: Spacing.sm,
    },
    cardLabel: {
        ...Typography.bodyBold,
        color: Colors.textMuted,
        marginLeft: Spacing.xs,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    lockerLine: { ...Typography.h2, marginTop: Spacing.xs },
    badge: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: Spacing.sm,
        paddingVertical: 4,
        borderRadius: 20,
        gap: 4,
    },
    badgeText: { fontSize: 12, fontWeight: "700" },
    muted: { ...Typography.body, color: Colors.textMuted },
    switchRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: Spacing.sm,
    },
    switchLabel: { ...Typography.bodyBold },
    hint: { ...Typography.caption, marginTop: 2 },
    warningBanner: {
        backgroundColor: "#FEF2F2",
        borderWidth: 1,
        borderColor: "#F87171",
        padding: Spacing.sm,
        borderRadius: 8,
        marginTop: Spacing.sm,
    },
    warningText: { color: "#B91C1C", fontWeight: "700", fontSize: 14 },
    warningSub: { color: "#991B1B", fontSize: 12, marginTop: 2 },
});
