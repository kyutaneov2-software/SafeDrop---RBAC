// src/app/+not-found.tsx
import { View, Text } from "react-native";
import { Link } from "expo-router";

export default function NotFound() {
    return (
        <View
            style={{
                flex: 1,
                padding: 24,
                justifyContent: "center",
                alignItems: "center",
                gap: 16,
            }}
        >
            <Text style={{ fontSize: 24, fontWeight: "700" }}>
                Route not found
            </Text>
            <Link href="/" style={{ color: "#0ea5e9", fontSize: 16 }}>
                Go home
            </Link>
        </View>
    );
}
