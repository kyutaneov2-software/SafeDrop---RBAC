/**
 * FILE: src/app/(rider)/drop/[parcelId].tsx
 *
 * DESCRIPTION:
 * The core workflow for the Rider.
 *
 * RESPONSIBILITIES:
 * Guides the rider through a 3-step process to complete a delivery:
 * 1. Open the physical locker via the IoT hardware.
 * 2. Take a photograph of the placed parcel.
 * 3. Confirm the drop (which triggers the database update and push notification).
 */
import { useCallback, useState } from "react";
import {
    View,
    Text,
    ScrollView,
    Image,
    StyleSheet,
    ActivityIndicator,
    Alert,
    Pressable,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Unlock, Camera, CheckCircle2, WifiOff } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import {
    getParcel,
    requestUnlock,
    uploadPhotoAndConfirmDrop,
    ClaimedParcel,
    RpcError,
} from "@/lib/parcels";
import { Button } from "@/components/ui/Button";
import { Colors, Spacing, Typography, Shadows } from "@/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";

// Tracks the state of the hardware unlock request
type UnlockState = "idle" | "sending" | "waiting";

export default function DropScreen() {
    // ---------------------------------------------------------
    // SECTION 1: State Management
    // ---------------------------------------------------------
    const { parcelId } = useLocalSearchParams<{ parcelId: string }>();
    const router = useRouter();

    const [parcel, setParcel] = useState<ClaimedParcel | null>(null);
    const [loading, setLoading] = useState(true);
    const [unlockState, setUnlockState] = useState<UnlockState>("idle");
    const [photoUri, setPhotoUri] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    // ---------------------------------------------------------
    // SECTION 2: Data Fetching
    // ---------------------------------------------------------
    useFocusEffect(
        useCallback(() => {
            (async () => {
                try {
                    // Fetch parcel details (includes locker online status)
                    setParcel(await getParcel(parcelId));
                } catch (e: any) {
                    Alert.alert(
                        "Error",
                        e?.message ?? "Could not load parcel",
                        [{ text: "Go Back", onPress: () => router.back() }],
                    );
                } finally {
                    setLoading(false);
                }
            })();
        }, [parcelId]),
    );

    // ---------------------------------------------------------
    // SECTION 3: Hardware Integration
    // ---------------------------------------------------------
    async function handleUnlock() {
        if (!parcel || unlockState !== "idle") return;
        setUnlockState("sending");

        try {
            // Send the command to the database. The ESP32 polls for this.
            await requestUnlock(parcel.id);
            setUnlockState("waiting");

            // Keep the button in a loading state for 6 seconds
            // to allow the physical servo to actuate.
            setTimeout(() => setUnlockState("idle"), 6000);
        } catch (e: any) {
            setUnlockState("idle");
            if (e instanceof RpcError && e.code === "AAL2_REQUIRED") {
                router.replace("/(auth)/mfa-challenge");
                return;
            }
            Alert.alert("Unlock failed", e?.message ?? "Unknown error");
        }
    }

    // ---------------------------------------------------------
    // SECTION 4: Delivery Logic
    // ---------------------------------------------------------
    async function handlePickPhoto() {
        // Request camera permission
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
            Alert.alert("Camera permission required");
            return;
        }

        // Launch native camera
        const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ["images"],
            quality: 0.6,
            allowsEditing: false,
        });

        if (!result.canceled && result.assets[0]) {
            setPhotoUri(result.assets[0].uri);
        }
    }

    async function handleConfirmDrop() {
        if (!parcel || !photoUri) return;

        const {
            data: { user },
        } = await supabase.auth.getUser();
        if (!user) return Alert.alert("Session expired. Please sign in again.");

        setSubmitting(true);
        try {
            // Uploads image to Supabase Storage and updates parcel status
            await uploadPhotoAndConfirmDrop(parcel.id, user.id, photoUri);

            Alert.alert("Success", "Parcel delivered. Customer notified.", [
                { text: "OK", onPress: () => router.back() },
            ]);
        } catch (e: any) {
            if (e instanceof RpcError && e.code === "AAL2_REQUIRED") {
                router.replace("/(auth)/mfa-challenge");
                return;
            }
            Alert.alert("Confirm failed", e?.message ?? "Unknown error");
        } finally {
            setSubmitting(false);
        }
    }

    // ---------------------------------------------------------
    // SECTION 5: Render Loading State
    // ---------------------------------------------------------
    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    if (!parcel) return null;

    // Determine if the locker is currently offline based on the database status
    const isOffline = !parcel.lockers?.is_online;

    // ---------------------------------------------------------
    // SECTION 6: Render Main UI
    // ---------------------------------------------------------
    return (
        <SafeAreaView style={styles.safeArea} edges={["top"]}>
            <ScrollView contentContainerStyle={styles.container}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>
                        {parcel.description ?? "Untitled Parcel"}
                    </Text>
                    <Text style={styles.codeLabel}>
                        Code:{" "}
                        <Text style={styles.codeValue}>
                            {parcel.delivery_code ?? "—"}
                        </Text>
                    </Text>
                </View>

                {/* Offline Warning */}
                {isOffline && (
                    <View style={styles.warningCard}>
                        <View style={styles.row}>
                            <WifiOff size={20} color={Colors.danger} />
                            <Text style={styles.warningTitle}>
                                Locker is Offline
                            </Text>
                        </View>
                        <Text style={styles.warningText}>
                            Check the ESP32 connection. You cannot open the
                            locker right now.
                        </Text>
                    </View>
                )}

                {/* Step 1: Unlock */}
                <View style={styles.stepCard}>
                    <View style={styles.stepHeader}>
                        <View style={styles.stepNumber}>
                            <Text style={styles.stepNumText}>1</Text>
                        </View>
                        <Text style={styles.stepTitle}>Open Locker</Text>
                    </View>
                    <Text style={styles.stepDesc}>
                        Tap to trigger the ESP32 and open the physical locker
                        door.
                    </Text>

                    <Button
                        title={
                            unlockState === "waiting"
                                ? "Locker Unlocking..."
                                : "Open Locker"
                        }
                        onPress={handleUnlock}
                        loading={unlockState === "sending"}
                        disabled={unlockState !== "idle" || isOffline}
                        icon={<Unlock size={18} color="#fff" />}
                        style={{ marginTop: Spacing.md }}
                    />
                </View>

                {/* Step 2: Photo */}
                <View style={styles.stepCard}>
                    <View style={styles.stepHeader}>
                        <View style={styles.stepNumber}>
                            <Text style={styles.stepNumText}>2</Text>
                        </View>
                        <Text style={styles.stepTitle}>Photograph Parcel</Text>
                    </View>
                    <Text style={styles.stepDesc}>
                        Take a photo showing the parcel safely inside the
                        locker.
                    </Text>

                    {photoUri ? (
                        <View style={styles.photoContainer}>
                            <Image
                                source={{ uri: photoUri }}
                                style={styles.photo}
                            />
                        </View>
                    ) : (
                        <Pressable
                            style={styles.photoPlaceholder}
                            onPress={handlePickPhoto}
                        >
                            <Camera size={32} color={Colors.textMuted} />
                            <Text style={styles.photoText}>
                                Tap to open camera
                            </Text>
                        </Pressable>
                    )}

                    {photoUri && (
                        <Button
                            title="Retake Photo"
                            variant="outline"
                            onPress={handlePickPhoto}
                            style={{ marginTop: Spacing.sm }}
                        />
                    )}
                </View>

                {/* Step 3: Confirm */}
                <View style={styles.stepCard}>
                    <View style={styles.stepHeader}>
                        <View style={styles.stepNumber}>
                            <Text style={styles.stepNumText}>3</Text>
                        </View>
                        <Text style={styles.stepTitle}>Confirm Drop</Text>
                    </View>
                    <Text style={styles.stepDesc}>
                        Close the locker door and confirm delivery.
                    </Text>

                    <Button
                        title="Confirm Delivery"
                        onPress={handleConfirmDrop}
                        loading={submitting}
                        disabled={!photoUri || submitting}
                        icon={<CheckCircle2 size={18} color="#fff" />}
                        style={{ marginTop: Spacing.md }}
                    />
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

// ---------------------------------------------------------
// SECTION 7: Styles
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
    header: { marginBottom: Spacing.sm },
    title: { ...Typography.h2 },
    codeLabel: {
        ...Typography.body,
        color: Colors.textMuted,
        marginTop: Spacing.xs,
    },
    codeValue: {
        ...Typography.bodyBold,
        color: Colors.primary,
        letterSpacing: 1,
    },
    warningCard: {
        backgroundColor: "#FEF2F2",
        borderWidth: 1,
        borderColor: "#F87171",
        padding: Spacing.md,
        borderRadius: 16,
        gap: Spacing.xs,
    },
    row: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
    warningTitle: { color: "#B91C1C", fontWeight: "700", fontSize: 16 },
    warningText: { color: "#991B1B", fontSize: 13, lineHeight: 18 },
    stepCard: {
        backgroundColor: Colors.surface,
        padding: Spacing.md,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border,
        ...Shadows.sm,
    },
    stepHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        marginBottom: Spacing.xs,
    },
    stepNumber: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: Colors.primary,
        alignItems: "center",
        justifyContent: "center",
    },
    stepNumText: { color: Colors.surface, fontSize: 12, fontWeight: "700" },
    stepTitle: { ...Typography.h3 },
    stepDesc: {
        ...Typography.body,
        color: Colors.textMuted,
        marginBottom: Spacing.sm,
        lineHeight: 20,
    },
    photoContainer: {
        borderRadius: 12,
        overflow: "hidden",
        backgroundColor: Colors.inputBackground,
    },
    photo: { width: "100%", aspectRatio: 4 / 3 },
    photoPlaceholder: {
        height: 140,
        borderRadius: 12,
        backgroundColor: Colors.inputBackground,
        alignItems: "center",
        justifyContent: "center",
        gap: Spacing.sm,
        borderWidth: 2,
        borderColor: Colors.border,
        borderStyle: "dashed",
    },
    photoText: {
        ...Typography.body,
        color: Colors.textMuted,
        fontWeight: "500",
    },
});
