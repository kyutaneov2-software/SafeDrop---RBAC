// src/app/(customer)/parcels/[id].tsx
import { useCallback, useState } from "react";
import {
    View,
    Text,
    ScrollView,
    Image,
    Pressable,
    StyleSheet,
    ActivityIndicator,
    Alert,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import {
    getCustomerParcel,
    requestUnlock,
    confirmRetrieve,
    signedPhotoUrl,
    CustomerParcel,
    RpcError,
} from "@/lib/parcels";

export default function ParcelDetail() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const [parcel, setParcel] = useState<CustomerParcel | null>(null);
    const [photoUrl, setPhotoUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [unlocking, setUnlocking] = useState(false);
    const [retrieving, setRetrieving] = useState(false);

    useFocusEffect(
        useCallback(() => {
            (async () => {
                try {
                    const p = await getCustomerParcel(id);
                    setParcel(p);
                    if (p.photo_url)
                        setPhotoUrl(await signedPhotoUrl(p.photo_url));
                } catch (e: any) {
                    Alert.alert(
                        "Could not load parcel",
                        e?.message ?? "Unknown error",
                    );
                } finally {
                    setLoading(false);
                }
            })();
        }, [id]),
    );

    async function handleUnlock() {
        if (!parcel || unlocking) return;
        setUnlocking(true);
        try {
            await requestUnlock(parcel.id);
            Alert.alert(
                "Locker unlocking",
                "The door will open in a few seconds.",
            );
            setTimeout(() => setUnlocking(false), 6000);
        } catch (e: any) {
            setUnlocking(false);
            if (e instanceof RpcError && e.code === "AAL2_REQUIRED") {
                router.replace("/(auth)/mfa-challenge");
                return;
            }
            Alert.alert("Unlock failed", e?.message ?? "Unknown error");
        }
    }

    async function handleRetrieve() {
        if (!parcel) return;
        setRetrieving(true);
        try {
            await confirmRetrieve(parcel.id);
            Alert.alert("Marked as retrieved", "Thanks!", [
                { text: "OK", onPress: () => router.back() },
            ]);
        } catch (e: any) {
            Alert.alert("Could not complete", e?.message ?? "Unknown error");
        } finally {
            setRetrieving(false);
        }
    }

    if (loading || !parcel)
        return (
            <View style={styles.center}>
                <ActivityIndicator />
            </View>
        );

    const canOpenLocker = parcel.status === "delivered";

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

            {parcel.photo_url && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Delivery photo</Text>
                    {photoUrl ? (
                        <Image
                            source={{ uri: photoUrl }}
                            style={styles.photo}
                        />
                    ) : (
                        <View style={[styles.photo, styles.photoPlaceholder]}>
                            <ActivityIndicator />
                            <Text style={{ color: "#999", marginTop: 8 }}>
                                Generating secure link...
                            </Text>
                        </View>
                    )}
                </View>
            )}

            {canOpenLocker && (
                <>
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>
                            Retrieve your parcel
                        </Text>
                        <Pressable
                            style={[
                                styles.button,
                                unlocking && styles.disabled,
                            ]}
                            onPress={handleUnlock}
                            disabled={unlocking}
                        >
                            {unlocking ? (
                                <Text style={styles.buttonText}>
                                    Unlocking…
                                </Text>
                            ) : (
                                <Text style={styles.buttonText}>
                                    Open locker
                                </Text>
                            )}
                        </Pressable>
                        <Text style={styles.hint}>
                            The door opens for a few seconds so you can grab it.
                        </Text>
                    </View>

                    <Pressable
                        style={[
                            styles.secondaryBtn,
                            retrieving && styles.disabled,
                        ]}
                        onPress={handleRetrieve}
                        disabled={retrieving}
                    >
                        {retrieving ? (
                            <ActivityIndicator />
                        ) : (
                            <Text style={styles.secondaryText}>
                                I've retrieved it
                            </Text>
                        )}
                    </Pressable>
                </>
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    container: { padding: 20, gap: 12 },
    title: { fontSize: 22, fontWeight: "700" },
    meta: { fontSize: 14, color: "#555" },
    code: { fontFamily: "monospace", fontWeight: "700", color: "#0ea5e9" },
    section: { marginTop: 12, gap: 8 },
    sectionTitle: { fontSize: 15, fontWeight: "600" },
    photo: {
        width: "100%",
        aspectRatio: 4 / 3,
        borderRadius: 8,
        backgroundColor: "#f3f4f6",
    },
    photoPlaceholder: { alignItems: "center", justifyContent: "center" },
    button: {
        backgroundColor: "#0ea5e9",
        padding: 14,
        borderRadius: 8,
        alignItems: "center",
    },
    buttonText: { color: "#fff", fontWeight: "600", fontSize: 15 },
    secondaryBtn: {
        marginTop: 16,
        borderWidth: 1,
        borderColor: "#22c55e",
        padding: 14,
        borderRadius: 8,
        alignItems: "center",
    },
    secondaryText: { color: "#22c55e", fontWeight: "600" },
    disabled: { opacity: 0.6 },
    hint: { fontSize: 12, color: "#666" },
});
