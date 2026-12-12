/**
 * FILE: src/app/(customer)/_layout.tsx
 *
 * DESCRIPTION:
 * The root layout for the Customer role.
 *
 * RESPONSIBILITIES:
 * Wraps the bottom tabs and the parcel detail screen in a Stack navigator.
 * This allows the detail screen to be pushed on top of the tabs, hiding
 * the bottom navigation bar while viewing specific parcel details.
 */
import { Stack } from "expo-router";

export default function CustomerLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            {/* The main tab navigation */}
            <Stack.Screen name="(tabs)" />

            {/* The detail screen pushed over the tabs */}
            <Stack.Screen
                name="parcels/[id]"
                options={{
                    headerShown: true,
                    title: "Parcel Details",
                    headerBackTitle: "Back",
                }}
            />
        </Stack>
    );
}
