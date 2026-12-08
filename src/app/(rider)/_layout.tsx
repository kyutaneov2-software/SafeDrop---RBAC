/**
 * src/app/(rider)/_layout.tsx
 *
 * The root layout for the Rider role. Wraps the bottom tabs
 * and the full-screen drop workflow in a Stack navigator.
 */
import { Stack } from "expo-router";

export default function RiderLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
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
