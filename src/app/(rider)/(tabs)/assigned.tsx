// src/app/(rider)/assigned.tsx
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
import { listAssigned, ClaimedParcel } from "@/lib/parcels";

export default function AssignedScreen() {
    const router = useRouter();
    const [items, setItems] = useState<ClaimedParcel[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const load = useCallback(async () => {
        try {
            setItems(await listAssigned());
        } catch (e: any) {
            Alert.alert(
                "Could not load assigned",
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

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator />
            </View>
        );
    }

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
                    <Text style={styles.emptyTitle}>No assigned parcels</Text>
                    <Text style={styles.emptySub}>
                        Claim one from the Pool tab
                    </Text>
                </View>
            }
            renderItem={({ item }) => (
                <Pressable
                    style={styles.card}
                    onPress={() => router.push(`/(rider)/drop/${item.id}`)}
                >
                    <View style={styles.row}>
                        <Text style={styles.cardTitle}>
                            {item.description ?? "Untitled parcel"}
                        </Text>
                        <Text style={styles.badge}>{item.status}</Text>
                    </View>
                    <Text style={styles.cardMeta}>
                        Delivery code:{" "}
                        <Text style={styles.code}>
                            {item.delivery_code ?? "—"}
                        </Text>
                    </Text>
                    <Text style={styles.cardMeta}>
                        Expected: {item.expected_date ?? "ASAP"}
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
    },
    cardTitle: { fontSize: 16, fontWeight: "600", flex: 1 },
    badge: {
        fontSize: 12,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
        backgroundColor: "#f3f4f6",
        color: "#333",
        overflow: "hidden",
    },
    cardMeta: { fontSize: 13, color: "#555" },
    code: { fontFamily: "monospace", fontWeight: "700", color: "#0ea5e9" },
});
