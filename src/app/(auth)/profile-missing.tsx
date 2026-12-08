// src/app/(auth)/profile-missing.tsx
import { View, Text, StyleSheet } from "react-native";

export default function ProfileMissingScreen() {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>Account setup incomplete</Text>
            <Text style={styles.body}>
                We couldn't find a profile for your account. Please contact
                support so we can finish setting up your SafeDrop access.
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 24, justifyContent: "center", gap: 12 },
    title: { fontSize: 22, fontWeight: "700", textAlign: "center" },
    body: { fontSize: 15, textAlign: "center", color: "#555", lineHeight: 22 },
});
