// src/app/(customer)/_layout.tsx
import { Stack } from "expo-router";

export default function CustomerLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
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
