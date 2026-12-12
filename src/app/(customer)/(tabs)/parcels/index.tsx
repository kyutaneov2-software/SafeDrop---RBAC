/**
 * FILE: src/app/(customer)/(tabs)/parcels/index.tsx
 *
 * DESCRIPTION:
 * Displays a scrollable list of all parcels belonging to the Customer.
 *
 * RESPONSIBILITIES:
 * Shows the parcel description, creation date, and a color-coded
 * status badge. Tapping a parcel navigates to its detailed view.
 */
import { useCallback, useState } from "react";
import {
    View,
    Text,
    FlatList,
    Pressable,
    StyleSheet,
    RefreshControl,
    ActivityIndicator,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Package, Box, ChevronRight } from "lucide-react-native";
import { listCustomerParcels, CustomerParcel } from "@/lib/parcels";
import { Colors, Spacing, Typography, Shadows } from "@/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";

// ---------------------------------------------------------
// SECTION 1: Constants (Status Mappings)
// ---------------------------------------------------------
// Maps database enums to human-readable labels
const STATUS_LABEL: Record<CustomerParcel["status"], string> = {
    pool_open: "Awaiting Rider",
    assigned: "Rider Assigned",
    in_transit: "On the Way",
    delivered: "In Locker",
    retrieved: "Retrieved",
    cancelled: "Cancelled",
};

// Maps statuses to specific UI colors
const STATUS_COLOR: Record<
    CustomerParcel["status"],
    { bg: string; text: string }
> = {
    pool_open: { bg: "#FEF3C7", text: "#92400E" },
    assigned: { bg: "#DBEAFE", text: "#1E40AF" },
    in_transit: { bg: "#E0E7FF", text: "#3730A3" },
    delivered: { bg: "#D1FAE5", text: "#065F46" },
    retrieved: { bg: "#F3F4F6", text: "#374151" },
    cancelled: { bg: "#FEE2E2", text: "#991B1B" },
};

export default function ParcelsList() {
    // ---------------------------------------------------------
    // SECTION 2: State & Data Fetching
    // ---------------------------------------------------------
    const router = useRouter();
    const [items, setItems] = useState<CustomerParcel[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const load = useCallback(async () => {
        try {
            setItems(await listCustomerParcels());
        } catch (e: any) {
            console.error(e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            load();
        }, [load]),
    );

    // ---------------------------------------------------------
    // SECTION 3: Render Loading State
    // ---------------------------------------------------------
    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    // ---------------------------------------------------------
    // SECTION 4: Render List UI
    // ---------------------------------------------------------
    return (
        <SafeAreaView style={styles.safeArea} edges={["top"]}>
            <FlatList
                data={items}
                keyExtractor={(it) => it.id}
                contentContainerStyle={styles.list}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => {
                            setRefreshing(true);
                            load();
                        }}
                        tintColor={Colors.primary}
                    />
                }
                // Empty state when the user has no parcels
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Box size={64} color={Colors.border} />
                        <Text style={styles.emptyTitle}>No Parcels Yet</Text>
                        <Text style={styles.emptySub}>
                            Create a delivery slot from the Home tab.
                        </Text>
                    </View>
                }
                renderItem={({ item }) => (
                    <Pressable
                        style={styles.card}
                        onPress={() =>
                            router.push(`/(customer)/parcels/${item.id}`)
                        }
                    >
                        <View style={styles.cardHeader}>
                            <View style={styles.iconBox}>
                                <Package size={20} color={Colors.primary} />
                            </View>
                            <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                                <Text
                                    style={styles.cardTitle}
                                    numberOfLines={1}
                                >
                                    {item.description ?? "Untitled Parcel"}
                                </Text>
                                <Text style={styles.meta}>
                                    {new Date(
                                        item.created_at,
                                    ).toLocaleDateString()}
                                </Text>
                            </View>
                            <ChevronRight size={20} color={Colors.textMuted} />
                        </View>

                        <View style={styles.cardFooter}>
                            <View
                                style={[
                                    styles.badge,
                                    {
                                        backgroundColor:
                                            STATUS_COLOR[item.status].bg,
                                    },
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.badgeText,
                                        {
                                            color: STATUS_COLOR[item.status]
                                                .text,
                                        },
                                    ]}
                                >
                                    {STATUS_LABEL[item.status]}
                                </Text>
                            </View>
                            <Text style={styles.codeText}>
                                Code:{" "}
                                <Text style={{ fontWeight: "700" }}>
                                    {item.delivery_code ?? "—"}
                                </Text>
                            </Text>
                        </View>
                    </Pressable>
                )}
            />
        </SafeAreaView>
    );
}

// ---------------------------------------------------------
// SECTION 5: Styles
// ---------------------------------------------------------
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: Colors.background },
    center: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: Colors.background,
    },
    list: { padding: Spacing.md, gap: Spacing.md },
    empty: {
        padding: Spacing.xl,
        alignItems: "center",
        justifyContent: "center",
        marginTop: Spacing.xxl,
        gap: Spacing.sm,
    },
    emptyTitle: { ...Typography.h3, color: Colors.textMuted },
    emptySub: { ...Typography.body, color: Colors.textMuted },
    card: {
        padding: Spacing.md,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: Colors.surface,
        ...Shadows.sm,
    },
    cardHeader: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: Spacing.md,
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: Colors.primaryLight,
        alignItems: "center",
        justifyContent: "center",
    },
    cardTitle: { ...Typography.bodyBold, flex: 1 },
    meta: { ...Typography.caption, marginTop: 2 },
    cardFooter: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        borderTopWidth: 1,
        borderTopColor: Colors.border,
        paddingTop: Spacing.sm,
    },
    badge: {
        paddingHorizontal: Spacing.sm,
        paddingVertical: 4,
        borderRadius: 6,
    },
    badgeText: { fontSize: 11, fontWeight: "700" },
    codeText: { ...Typography.caption, color: Colors.textMuted },
});
