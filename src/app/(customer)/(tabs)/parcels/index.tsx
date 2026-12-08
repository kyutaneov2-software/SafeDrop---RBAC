// src/app/(customer)/parcels/index.tsx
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
import { listCustomerParcels, CustomerParcel } from "@/lib/parcels";

const STATUS_LABEL: Record<CustomerParcel["status"], string> = {
    pool_open: "Awaiting rider",
    assigned: "Rider assigned",
    in_transit: "On the way",
    delivered: "In your locker",
    retrieved: "Retrieved",
    cancelled: "Cancelled",
};

const STATUS_COLOR: Record<CustomerParcel["status"], string> = {
    pool_open: "#f59e0b",
    assigned: "#3b82f6",
    in_transit: "#8b5cf6",
    delivered: "#22c55e",
    retrieved: "#6b7280",
    cancelled: "#ef4444",
};

export default function ParcelsList() {
    const router = useRouter();
    const [items, setItems] = useState<CustomerParcel[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const load = useCallback(async () => {
        try {
            setItems(await listCustomerParcels());
        } catch (e: any) {
            Alert.alert(
                "Could not load parcels",
                e?.message ?? "Unknown error",
            );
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

    if (loading)
        return (
            <View style={styles.center}>
                <ActivityIndicator />
            </View>
        );

    return (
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
                />
            }
            ListEmptyComponent={
                <View style={styles.empty}>
                    <Text style={styles.emptyTitle}>No parcels yet</Text>
                    <Text style={styles.emptySub}>
                        Create one from the Home tab.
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
                    <View style={styles.row}>
                        <Text style={styles.cardTitle}>
                            {item.description ?? "Untitled"}
                        </Text>
                        <View
                            style={[
                                styles.badge,
                                { backgroundColor: STATUS_COLOR[item.status] },
                            ]}
                        >
                            <Text style={styles.badgeText}>
                                {STATUS_LABEL[item.status]}
                            </Text>
                        </View>
                    </View>
                    <Text style={styles.meta}>
                        Code:{" "}
                        <Text style={styles.code}>
                            {item.delivery_code ?? "—"}
                        </Text>
                        {item.delivery_code_is_public
                            ? " (public)"
                            : " (private)"}
                    </Text>
                    <Text style={styles.meta}>
                        {new Date(item.created_at).toLocaleString()}
                    </Text>
                </Pressable>
            )}
        />
    );
}

const styles = StyleSheet.create({
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    list: { padding: 16, gap: 12 },
    empty: { padding: 40, alignItems: "center", gap: 6 },
    emptyTitle: { fontSize: 16, fontWeight: "600" },
    emptySub: { fontSize: 14, color: "#666" },
    card: {
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#e5e5e5",
        backgroundColor: "#fff",
        gap: 4,
    },
    row: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 8,
    },
    cardTitle: { fontSize: 16, fontWeight: "600", flex: 1 },
    badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
    badgeText: { color: "#fff", fontSize: 11, fontWeight: "700" },
    meta: { fontSize: 13, color: "#555" },
    code: { fontFamily: "monospace", fontWeight: "700", color: "#0ea5e9" },
});
