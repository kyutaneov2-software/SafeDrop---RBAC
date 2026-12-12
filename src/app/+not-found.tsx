/**
 * FILE: src/app/+not-found.tsx
 *
 * DESCRIPTION:
 * This is the global 404 fallback screen.
 *
 * WHY IT EXISTS:
 * If a user tries to navigate to a route that doesn't exist (or a deep link
 * fails), Expo Router will catch it and display this screen instead of
 * crashing the app.
 */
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
            {/* Visual indicator that the route failed */}
            <Text style={{ fontSize: 24, fontWeight: "700" }}>
                Route not found
            </Text>

            {/* A link to force the user back to the root path, which triggers 
                the auth guard to route them to the correct destination. */}
            <Link
                href="/"
                style={{ color: "#0ea5e9", fontSize: 16, fontWeight: "600" }}
            >
                Go back home
            </Link>
        </View>
    );
}
