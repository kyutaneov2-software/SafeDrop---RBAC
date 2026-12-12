/**
 * FILE: src/app/(rider)/_layout.tsx
 *
 * DESCRIPTION:
 * The root layout for the Rider role.
 *
 * RESPONSIBILITIES:
 * Wraps the bottom tabs and the full-screen drop workflow in a Stack navigator.
 * This is essential because the "Drop" screen is a detailed workflow that
 * should cover the entire screen, hiding the bottom navigation tabs while
 * the rider is performing a delivery.
 */
import { Stack } from "expo-router";

export default function RiderLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            {/* The main tab navigation for the Rider */}
            <Stack.Screen name="(tabs)" />

            {/* The full-screen drop workflow pushed over the tabs */}
            <Stack.Screen
                name="drop/[parcelId]"
                options={{
                    headerShown: true,
                    title: "Drop Parcel",
                    headerBackTitle: "Back",
                }}
            />
        </Stack>
    );
}
