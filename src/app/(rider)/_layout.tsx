// src/app/(rider)/_layout.tsx
import { Stack } from "expo-router";

export default function RiderLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
                name="drop/[parcelId]"
                options={{
                    headerShown: true,
                    title: "Drop parcel",
                    headerBackTitle: "Back",
                }}
            />
        </Stack>
    );
}
