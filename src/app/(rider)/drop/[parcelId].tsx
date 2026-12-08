// src/app/(rider)/drop/[parcelId].tsx
import { useCallback, useState } from "react";
import {
    View,
    Text,
    ScrollView,
    Pressable,
    Image,
    StyleSheet,
    ActivityIndicator,
    Alert,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { supabase } from "@/lib/supabase";
import {
    getParcel,
    requestUnlock,
    uploadPhotoAndConfirmDrop,
    ClaimedParcel,
    RpcError,
} from "@/lib/parcels";

type UnlockState = "idle" | "sending" | "waiting";

export default function DropScreen() {
    const { parcelId } = useLocalSearchParams<{ parcelId: string }>();
    const router = useRouter();
    const [parcel, setParcel] = useState<ClaimedParcel | null>(null);
    const [loading, setLoading] = useState(true);

    const [unlockState, setUnlockState] = useState<UnlockState>("idle");
    const [photoUri, setPhotoUri] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useFocusEffect(
        useCallback(() => {
            (async () => {
                try {
                    setParcel(await getParcel(parcelId));
                } catch (e: any) {
                    Alert.alert(
                        "Could not load parcel",
                        e?.message ?? "Unknown error",
                        [{ text: "Back", onPress: () => router.back() }],
                    );
                } finally {
                    setLoading(false);
                }
            })();
        }, [parcelId]),
    );

    async function handleUnlock() {
        if (!parcel || unlockState !== "idle") return;
        setUnlockState("sending");
        try {
            await requestUnlock(parcel.id);
            setUnlockState("waiting");
            // ESP32 polls every 3s. Hide the spinner after ~6s — enough time for
            // the servo to fire and the rider to see the door open physically.
            setTimeout(() => setUnlockState("idle"), 6000);
        } catch (e: any) {
            setUnlockState("idle");
            if (e instanceof RpcError && e.code === "AAL2_REQUIRED") {
                Alert.alert(
                    "2FA required",
                    "Please verify your authenticator code.",
                );
                router.replace("/(auth)/mfa-challenge");
                return;
            }
            Alert.alert("Unlock failed", e?.message ?? "Unknown error");
        }
    }

    async function handlePickPhoto() {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
            Alert.alert("Camera permission required");
            return;
        }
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
        if (!parcel || !photoUri) {
            Alert.alert(
                "Photo required",
                "Please capture a photo of the parcel in the locker.",
            );
            return;
        }
        const {
            data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
            Alert.alert("Session expired", "Please sign in again.");
            return;
        }
        setSubmitting(true);
        try {
            await uploadPhotoAndConfirmDrop(parcel.id, user.id, photoUri);
            Alert.alert(
                "Drop confirmed",
                "Parcel delivered. Customer notified.",
                [{ text: "OK", onPress: () => router.back() }],
            );
        } catch (e: any) {
            if (e instanceof RpcError && e.code === "AAL2_REQUIRED") {
                Alert.alert(
                    "2FA required",
                    "Please verify your authenticator code.",
                );
                router.replace("/(auth)/mfa-challenge");
                return;
            }
            Alert.alert("Confirm failed", e?.message ?? "Unknown error");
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
    if (!parcel) {
        return (
            <View style={styles.center}>
                <Text>Parcel not available.</Text>
                <Pressable
                    onPress={() => router.back()}
                    style={{ marginTop: 12 }}
                >
                    <Text style={{ color: "#0ea5e9" }}>Go back</Text>
                </Pressable>
            </View>
        );
    }

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Text style={styles.title}>
                {parcel.description ?? "Untitled parcel"}
            </Text>
            <Text style={styles.meta}>Status: {parcel.status}</Text>
            <Text style={styles.meta}>
                Delivery code:{" "}
                <Text style={styles.code}>{parcel.delivery_code ?? "—"}</Text>
            </Text>

            {/* Step 1 — Open locker */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>1. Open the locker</Text>
                <Pressable
                    style={[
                        styles.button,
                        unlockState !== "idle" && styles.disabled,
                    ]}
                    onPress={handleUnlock}
                    disabled={unlockState !== "idle"}
                >
                    {unlockState === "idle" && (
                        <Text style={styles.buttonText}>Open locker</Text>
                    )}
                    {unlockState === "sending" && (
                        <ActivityIndicator color="#fff" />
                    )}
                    {unlockState === "waiting" && (
                        <Text style={styles.buttonText}>Locker unlocking…</Text>
                    )}
                </Pressable>
                {unlockState === "waiting" && (
                    <Text style={styles.hint}>
                        The door will open in a few seconds.
                    </Text>
                )}
            </View>

            {/* Step 2 — Photo */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                    2. Photograph the parcel inside
                </Text>
                {photoUri ? (
                    <Image source={{ uri: photoUri }} style={styles.photo} />
                ) : (
                    <View style={[styles.photo, styles.photoPlaceholder]}>
                        <Text style={{ color: "#999" }}>No photo yet</Text>
                    </View>
                )}
                <Pressable
                    style={styles.secondaryBtn}
                    onPress={handlePickPhoto}
                >
                    <Text style={styles.secondaryText}>
                        {photoUri ? "Retake photo" : "Take photo"}
                    </Text>
                </Pressable>
            </View>

            {/* Step 3 — Confirm */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>3. Confirm drop</Text>
                <Pressable
                    style={[
                        styles.button,
                        (submitting || !photoUri) && styles.disabled,
                    ]}
                    onPress={handleConfirmDrop}
                    disabled={submitting || !photoUri}
                >
                    {submitting ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.buttonText}>Confirm drop</Text>
                    )}
                </Pressable>
                <Text style={styles.hint}>
                    The customer will be notified that their parcel is inside.
                </Text>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    container: { padding: 20, gap: 16 },
    title: { fontSize: 22, fontWeight: "700" },
    meta: { fontSize: 14, color: "#555" },
    code: { fontFamily: "monospace", fontWeight: "700", color: "#0ea5e9" },
    section: { marginTop: 12, gap: 8 },
    sectionTitle: { fontSize: 16, fontWeight: "600" },
    button: {
        backgroundColor: "#0ea5e9",
        padding: 14,
        borderRadius: 8,
        alignItems: "center",
    },
    buttonText: { color: "#fff", fontWeight: "600", fontSize: 15 },
    secondaryBtn: {
        borderWidth: 1,
        borderColor: "#0ea5e9",
        padding: 12,
        borderRadius: 8,
        alignItems: "center",
    },
    secondaryText: { color: "#0ea5e9", fontWeight: "600" },
    disabled: { opacity: 0.6 },
    hint: { fontSize: 12, color: "#666", marginTop: 4 },
    photo: {
        width: "100%",
        aspectRatio: 4 / 3,
        borderRadius: 8,
        backgroundColor: "#f3f4f6",
    },
    photoPlaceholder: { alignItems: "center", justifyContent: "center" },
});
