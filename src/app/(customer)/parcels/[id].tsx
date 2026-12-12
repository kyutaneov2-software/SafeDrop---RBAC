/**
 * FILE: src/app/(customer)/parcels/[id].tsx
 *
 * DESCRIPTION:
 * The detailed view of a specific parcel.
 *
 * RESPONSIBILITIES:
 * 1. Display the photo uploaded by the Rider (using a secure signed URL).
 * 2. Show the parcel's metadata (status, date).
 * 3. If the parcel is delivered, provide buttons to open the locker
 *    and mark the parcel as retrieved.
 */
import { useCallback, useState } from "react";
import {
    View,
    Text,
    ScrollView,
    Image,
    StyleSheet,
    Alert,
    ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { MapPin, Clock, Camera, Unlock } from "lucide-react-native";
import {
    getCustomerParcel,
    requestUnlock,
    confirmRetrieve,
    signedPhotoUrl,
    CustomerParcel,
    RpcError,
} from "@/lib/parcels";
import { Button } from "@/components/ui/Button";
import { Colors, Spacing, Typography, Shadows } from "@/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ParcelDetail() {
    // ---------------------------------------------------------
    // SECTION 1: State Management
    // ---------------------------------------------------------
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();

    const [parcel, setParcel] = useState<CustomerParcel | null>(null);
    const [photoUrl, setPhotoUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [unlocking, setUnlocking] = useState(false);
    const [retrieving, setRetrieving] = useState(false);

    // ---------------------------------------------------------
    // SECTION 2: Data Fetching
    // ---------------------------------------------------------
    useFocusEffect(
        useCallback(() => {
            (async () => {
                try {
                    // Fetch the parcel details
                    const p = await getCustomerParcel(id);
                    setParcel(p);

                    // If a photo exists, generate a temporary signed URL to view it
                    if (p.photo_url) {
                        setPhotoUrl(await signedPhotoUrl(p.photo_url));
                    }
                } catch (e: any) {
                    Alert.alert("Error", e?.message ?? "Could not load parcel");
                } finally {
                    setLoading(false);
                }
            })();
        }, [id]),
    );

    // ---------------------------------------------------------
    // SECTION 3: Actions (Unlock and Retrieve)
    // ---------------------------------------------------------
    async function handleUnlock() {
        if (!parcel || unlocking) return;
        setUnlocking(true);

        try {
            // Calls the secure RPC to trigger the ESP32
            await requestUnlock(parcel.id);
            Alert.alert("Unlocking", "The locker door will open shortly.");

            // Keep the button in a loading state for 6 seconds
            // to mimic the time it takes for the servo to actuate.
            setTimeout(() => setUnlocking(false), 6000);
        } catch (e: any) {
            setUnlocking(false);
            // Handle expired AAL2 session
            if (e instanceof RpcError && e.code === "AAL2_REQUIRED") {
                router.replace("/(auth)/mfa-challenge");
                return;
            }
            Alert.alert("Unlock Failed", e?.message ?? "Unknown error");
        }
    }

    async function handleRetrieve() {
        if (!parcel) return;
        setRetrieving(true);

        try {
            await confirmRetrieve(parcel.id);
            Alert.alert("Success", "Parcel marked as retrieved.", [
                { text: "OK", onPress: () => router.back() },
            ]);
        } catch (e: any) {
            Alert.alert("Error", e?.message ?? "Could not complete");
        } finally {
            setRetrieving(false);
        }
    }

    // ---------------------------------------------------------
    // SECTION 4: Render Loading State
    // ---------------------------------------------------------
    if (loading || !parcel) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    // Only show retrieval actions if the parcel is currently in the locker
    const canOpenLocker = parcel.status === "delivered";

    // ---------------------------------------------------------
    // SECTION 5: Render Main UI
    // ---------------------------------------------------------
    return (
        <SafeAreaView style={styles.safeArea} edges={["top"]}>
            <ScrollView contentContainerStyle={styles.container}>
                {/* Header Section */}
                <View style={styles.header}>
                    <Text style={styles.title}>
                        {parcel.description ?? "Untitled Parcel"}
                    </Text>
                    <View style={styles.codeRow}>
                        <Text style={styles.codeLabel}>Delivery Code:</Text>
                        <Text style={styles.codeValue}>
                            {parcel.delivery_code ?? "—"}
                        </Text>
                    </View>
                </View>

                {/* Delivery Photo Section */}
                {parcel.photo_url && (
                    <View style={styles.photoSection}>
                        <View style={styles.sectionHeader}>
                            <Camera size={18} color={Colors.textMuted} />
                            <Text style={styles.sectionTitle}>
                                Delivery Photo
                            </Text>
                        </View>
                        <View style={styles.photoContainer}>
                            {photoUrl ? (
                                <Image
                                    source={{ uri: photoUrl }}
                                    style={styles.photo}
                                />
                            ) : (
                                <View
                                    style={[
                                        styles.photo,
                                        styles.photoPlaceholder,
                                    ]}
                                >
                                    <ActivityIndicator color={Colors.primary} />
                                </View>
                            )}
                        </View>
                    </View>
                )}

                {/* Metadata Card */}
                <View style={styles.infoCard}>
                    <View style={styles.infoRow}>
                        <MapPin size={18} color={Colors.textMuted} />
                        <Text style={styles.infoText}>
                            Status:{" "}
                            {parcel.status.replace("_", " ").toUpperCase()}
                        </Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Clock size={18} color={Colors.textMuted} />
                        <Text style={styles.infoText}>
                            Created:{" "}
                            {new Date(parcel.created_at).toLocaleString()}
                        </Text>
                    </View>
                </View>

                {/* Action Buttons */}
                {canOpenLocker && (
                    <View style={styles.actions}>
                        <Text style={styles.sectionTitle}>Retrieve Parcel</Text>
                        <Text style={styles.actionsSub}>
                            Open the locker to grab your package, then confirm
                            retrieval.
                        </Text>

                        <Button
                            title="Open Locker"
                            onPress={handleUnlock}
                            loading={unlocking}
                            icon={<Unlock size={20} color="#fff" />}
                            style={{ marginTop: Spacing.md }}
                        />

                        <Button
                            title="I've Retrieved It"
                            variant="outline"
                            onPress={handleRetrieve}
                            loading={retrieving}
                            style={{ marginTop: Spacing.sm }}
                        />
                    </View>
                )}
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
    container: { padding: Spacing.md, gap: Spacing.lg },
    header: { marginBottom: Spacing.xs },
    title: { ...Typography.h1 },
    codeRow: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: Spacing.sm,
        gap: Spacing.sm,
    },
    codeLabel: { ...Typography.body, color: Colors.textMuted },
    codeValue: { ...Typography.h2, color: Colors.primary, letterSpacing: 2 },
    photoSection: { gap: Spacing.sm },
    sectionHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.xs,
    },
    sectionTitle: { ...Typography.bodyBold, color: Colors.textMuted },
    photoContainer: {
        borderRadius: 16,
        overflow: "hidden",
        backgroundColor: Colors.inputBackground,
        ...Shadows.sm,
    },
    photo: { width: "100%", aspectRatio: 4 / 3 },
    photoPlaceholder: { alignItems: "center", justifyContent: "center" },
    infoCard: {
        backgroundColor: Colors.surface,
        padding: Spacing.md,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        gap: Spacing.md,
    },
    infoRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
    infoText: { ...Typography.body, color: Colors.text },
    actions: { marginTop: Spacing.md },
    actionsSub: {
        ...Typography.body,
        color: Colors.textMuted,
        marginTop: Spacing.xs,
    },
});
