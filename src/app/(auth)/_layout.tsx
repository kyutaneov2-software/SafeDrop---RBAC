// src/app/(auth)/_layout.tsx
import { Stack } from "expo-router";

export default function AuthLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="sign-in" />
            <Stack.Screen name="sign-up" />
            <Stack.Screen name="mfa-enroll" />
            <Stack.Screen name="mfa-challenge" />
            <Stack.Screen name="profile-missing" />
        </Stack>
    );
}
