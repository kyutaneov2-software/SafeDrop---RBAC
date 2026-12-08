/**
 * src/app/(rider)/(tabs)/pool.tsx
 *
 * The Rider's dashboard for finding work.
 * Features a manual code entry section for private deliveries and a
 * scrollable list of public parcels.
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
    KeyboardAvoidingView,
    Platform,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Package, KeyRound, ChevronRight, Clock } from "lucide-react-native";
import {
    listPool,
    claimParcel,
    claimParcelByCode,
    PoolParcel,
    RpcError,
} from "@/lib/parcels";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Colors, Spacing, Typography, Shadows } from "@/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PoolScreen() {
    const router = useRouter();
    const [items, setItems] = useState<PoolParcel[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [claimingId, setClaimingId] = useState<string | null>(null);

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
                    "Please verify your authenticator code.",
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
                    "Please verify your authenticator code.",
                );
                router.replace("/(auth)/mfa-challenge");
                return;
            }
            if (e.message?.includes("INVALID_CODE_OR_UNAVAILABLE")) {
                Alert.alert(
                    "Invalid code",
                    "This code is wrong, used, or unavailable.",
                );
            } else {
                Alert.alert("Claim failed", e?.message ?? "Unknown error");
            }
        } finally {
            setClaimingCode(false);
        }
    }

    if (loading)
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );

    const header = (
        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
            <View style={styles.card}>
                <View style={styles.row}>
                    <KeyRound size={20} color={Colors.primary} />
                    <Text style={styles.cardTitle}>Private Delivery</Text>
                </View>
                <Text style={styles.hint}>
                    Enter the code provided by the customer.
                </Text>
                <Input
                    placeholder="e.g. A1B2C3"
                    autoCapitalize="characters"
                    value={privateCode}
                    onChangeText={setPrivateCode}
                    style={{ marginTop: Spacing.sm, marginBottom: Spacing.sm }}
                />
                <Button
                    title="Claim Parcel"
                    onPress={handlePrivateClaim}
                    loading={claimingCode}
                    disabled={!privateCode || claimingCode}
                />
            </View>

            <Text style={[styles.sectionTitle, { marginTop: Spacing.lg }]}>
                Public Pool
            </Text>
        </KeyboardAvoidingView>
    );

    return (
        <SafeAreaView style={styles.safeArea} edges={["top"]}>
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
                        tintColor={Colors.primary}
                    />
                }
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Package size={64} color={Colors.border} />
                        <Text style={styles.emptyTitle}>No Public Parcels</Text>
                        <Text style={styles.emptySub}>
                            Pull down to refresh.
                        </Text>
                    </View>
                }
                renderItem={({ item }) => (
                    <Pressable
                        style={styles.publicCard}
                        onPress={() => handleClaim(item)}
                        disabled={claimingId === item.id}
                    >
                        <View style={styles.row}>
                            <View style={styles.iconBox}>
                                <Package size={20} color={Colors.primary} />
                            </View>
                            <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                                <Text style={styles.cardTitle}>
                                    {item.description ?? "Untitled parcel"}
                                </Text>
                                <View style={styles.metaRow}>
                                    <Clock size={14} color={Colors.textMuted} />
                                    <Text style={styles.meta}>
                                        Expected: {item.expected_date ?? "ASAP"}
                                    </Text>
                                </View>
                            </View>
                            {claimingId === item.id ? (
                                <ActivityIndicator color={Colors.primary} />
                            ) : (
                                <ChevronRight
                                    size={20}
                                    color={Colors.textMuted}
                                />
                            )}
                        </View>
                    </Pressable>
                )}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: Colors.background },
    center: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: Colors.background,
    },
    list: { padding: Spacing.md, gap: Spacing.md },
    card: {
        padding: Spacing.md,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: Colors.surface,
        ...Shadows.sm,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: Spacing.sm,
    },
    cardTitle: { ...Typography.bodyBold },
    hint: { ...Typography.caption, marginBottom: Spacing.xs },
    sectionTitle: { ...Typography.h3, marginBottom: Spacing.sm },
    empty: {
        padding: Spacing.xl,
        alignItems: "center",
        justifyContent: "center",
        marginTop: Spacing.xl,
        gap: Spacing.sm,
    },
    emptyTitle: { ...Typography.h3, color: Colors.textMuted },
    emptySub: { ...Typography.body, color: Colors.textMuted },
    publicCard: {
        padding: Spacing.md,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: Colors.surface,
        ...Shadows.sm,
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: Colors.primaryLight,
        alignItems: "center",
        justifyContent: "center",
    },
    metaRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        marginTop: 4,
    },
    meta: { ...Typography.caption, color: Colors.textMuted },
});
