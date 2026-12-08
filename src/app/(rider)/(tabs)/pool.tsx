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
    TextInput,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import {
    listPool,
    claimParcel,
    claimParcelByCode,
    PoolParcel,
    RpcError,
} from "@/lib/parcels";

export default function PoolScreen() {
    const router = useRouter();
    const [items, setItems] = useState<PoolParcel[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [claimingId, setClaimingId] = useState<string | null>(null);

    // New state for private code claim
    const [privateCode, setPrivateCode] = useState("");
    const [claimingCode, setClaimingCode] = useState(false);

    const load = useCallback(async () => {
        try {
            setItems(await listPool());
        } catch (e: any) {
            Alert.alert("Could not load pool", e?.message ?? "Unknown error");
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

    async function handleClaim(p: PoolParcel) {
        setClaimingId(p.id);
        try {
            await claimParcel(p.id);
            router.push(`/(rider)/drop/${p.id}`);
            load();
        } catch (e: any) {
            if (e instanceof RpcError && e.code === "AAL2_REQUIRED") {
                Alert.alert(
                    "2FA required",
                    "Please verify your authenticator code to continue.",
                );
                router.replace("/(auth)/mfa-challenge");
                return;
            }
            Alert.alert(
                "Claim failed",
                e?.message ?? "Someone else may have claimed it.",
            );
            load();
        } finally {
            setClaimingId(null);
        }
    }

    async function handlePrivateClaim() {
        const code = privateCode.trim().toUpperCase();
        if (!code) return;

        setClaimingCode(true);
        try {
            const parcel = await claimParcelByCode(code);
            setPrivateCode("");
            router.push(`/(rider)/drop/${parcel.id}`);
            load();
        } catch (e: any) {
            if (e instanceof RpcError && e.code === "AAL2_REQUIRED") {
                Alert.alert(
                    "2FA required",
                    "Please verify your authenticator code to continue.",
                );
                router.replace("/(auth)/mfa-challenge");
                return;
            }
            if (e.message?.includes("INVALID_CODE_OR_UNAVAILABLE")) {
                Alert.alert(
                    "Invalid code",
                    "This code is wrong, already used, or the parcel is no longer available.",
                );
            } else {
                Alert.alert("Claim failed", e?.message ?? "Unknown error");
            }
        } finally {
            setClaimingCode(false);
        }
    }

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator />
            </View>
        );
    }

    const header = (
        <View style={styles.headerContainer}>
            <Text style={styles.sectionTitle}>Private Delivery</Text>
            <View style={styles.codeRow}>
                <TextInput
                    style={styles.codeInput}
                    placeholder="Enter code (e.g. A1B2C3)"
                    autoCapitalize="characters"
                    value={privateCode}
                    onChangeText={setPrivateCode}
                />
                <Pressable
                    style={[
                        styles.codeBtn,
                        (!privateCode || claimingCode) && styles.disabled,
                    ]}
                    onPress={handlePrivateClaim}
                    disabled={!privateCode || claimingCode}
                >
                    {claimingCode ? (
                        <ActivityIndicator color="#fff" size="small" />
                    ) : (
                        <Text style={styles.codeBtnText}>Claim</Text>
                    )}
                </Pressable>
            </View>

            <Text style={[styles.sectionTitle, { marginTop: 24 }]}>
                Public Pool
            </Text>
        </View>
    );

    return (
        <FlatList
            data={items}
            keyExtractor={(it) => it.id}
            contentContainerStyle={styles.list}
            ListHeaderComponent={header}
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
                    <Text style={styles.emptyTitle}>
                        No public parcels in the pool
                    </Text>
                    <Text style={styles.emptySub}>Pull down to refresh</Text>
                </View>
            }
            renderItem={({ item }) => (
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>
                        {item.description ?? "Untitled parcel"}
                    </Text>
                    <Text style={styles.cardMeta}>
                        Expected: {item.expected_date ?? "ASAP"}
                    </Text>
                    <Text style={styles.cardMeta}>
                        Posted: {new Date(item.created_at).toLocaleString()}
                    </Text>
                    <Pressable
                        style={[
                            styles.claimBtn,
                            claimingId === item.id && styles.disabled,
                        ]}
                        onPress={() => handleClaim(item)}
                        disabled={claimingId === item.id}
                    >
                        {claimingId === item.id ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.claimText}>Claim parcel</Text>
                        )}
                    </Pressable>
                </View>
            )}
        />
    );
}

const styles = StyleSheet.create({
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    list: { padding: 16, gap: 12 },
    headerContainer: { marginBottom: 16 },
    sectionTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: "#333",
        marginBottom: 8,
    },
    codeRow: { flexDirection: "row", gap: 8 },
    codeInput: {
        flex: 1,
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 8,
        paddingHorizontal: 12,
        fontSize: 16,
        textTransform: "uppercase",
    },
    codeBtn: {
        backgroundColor: "#0ea5e9",
        paddingHorizontal: 20,
        borderRadius: 8,
        justifyContent: "center",
    },
    codeBtnText: { color: "#fff", fontWeight: "600" },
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
    cardTitle: { fontSize: 16, fontWeight: "600" },
    cardMeta: { fontSize: 13, color: "#555" },
    claimBtn: {
        marginTop: 10,
        backgroundColor: "#0ea5e9",
        padding: 12,
        borderRadius: 8,
        alignItems: "center",
    },
    claimText: { color: "#fff", fontWeight: "600", fontSize: 15 },
    disabled: { opacity: 0.6 },
});
