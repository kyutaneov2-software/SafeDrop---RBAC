/**
 * FILE: src/app/(rider)/(tabs)/assigned.tsx
 *
 * DESCRIPTION:
 * Displays the list of parcels the Rider has already claimed.
 *
 * RESPONSIBILITIES:
 * Shows active deliveries. Tapping a card navigates the rider to the
 * full-screen Drop workflow to complete the delivery.
 */
import { useCallback, useState } from "react";
import {
    View,
    Text,
    FlatList,
    Pressable,
    StyleSheet,
    ActivityIndicator,
    RefreshControl,
    Alert,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { ClipboardList, ChevronRight, MapPin } from "lucide-react-native";
import { listAssigned, ClaimedParcel } from "@/lib/parcels";
import { Colors, Spacing, Typography, Shadows } from "@/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";

export default function AssignedScreen() {
    // ---------------------------------------------------------
    // SECTION 1: State & Data Fetching
    // ---------------------------------------------------------
    const router = useRouter();
    const [items, setItems] = useState<ClaimedParcel[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const load = useCallback(async () => {
        try {
            setItems(await listAssigned());
        } catch (e: any) {
            Alert.alert("Error", e?.message ?? "Could not load assigned");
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
    // SECTION 2: Render Loading State
    // ---------------------------------------------------------
    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    // ---------------------------------------------------------
    // SECTION 3: Render Main UI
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
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <ClipboardList size={64} color={Colors.border} />
                        <Text style={styles.emptyTitle}>
                            No Assigned Parcels
                        </Text>
                        <Text style={styles.emptySub}>
                            Claim one from the Pool tab.
                        </Text>
                    </View>
                }
                renderItem={({ item }) => (
                    <Pressable
                        style={styles.card}
                        onPress={() => router.push(`/(rider)/drop/${item.id}`)}
                    >
                        <View style={styles.row}>
                            <View style={styles.iconBox}>
                                <MapPin size={20} color={Colors.primary} />
                            </View>
                            <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                                <Text style={styles.cardTitle}>
                                    {item.description ?? "Untitled parcel"}
                                </Text>
                                <Text style={styles.code}>
                                    Code: {item.delivery_code ?? "—"}
                                </Text>
                            </View>
                            <ChevronRight size={20} color={Colors.textMuted} />
                        </View>
                        <View style={styles.footer}>
                            <View
                                style={[
                                    styles.badge,
                                    { backgroundColor: "#DBEAFE" },
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.badgeText,
                                        { color: "#1E40AF" },
                                    ]}
                                >
                                    {item.status.toUpperCase()}
                                </Text>
                            </View>
                        </View>
                    </Pressable>
                )}
            />
        </SafeAreaView>
    );
}

// ---------------------------------------------------------
// SECTION 4: Styles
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
        marginTop: Spacing.xl,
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
    row: { flexDirection: "row", alignItems: "center" },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: Colors.primaryLight,
        alignItems: "center",
        justifyContent: "center",
    },
    cardTitle: { ...Typography.bodyBold },
    code: { ...Typography.caption, color: Colors.textMuted, marginTop: 2 },
    footer: {
        flexDirection: "row",
        marginTop: Spacing.sm,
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
});
