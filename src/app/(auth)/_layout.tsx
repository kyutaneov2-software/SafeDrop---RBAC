/**
 * FILE: src/app/(auth)/_layout.tsx
 *
 * DESCRIPTION:
 * The root layout for the authentication flow.
 *
 * RESPONSIBILITIES:
 * Configures the Stack Navigator that holds all the unauthenticated screens.
 * The `headerShown: false` option is used because each individual auth screen
 * implements its own custom SafeAreaView and header layout.
 */
import { Stack } from "expo-router";

export default function AuthLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            {/* Login and Registration */}
            <Stack.Screen name="sign-in" />
            <Stack.Screen name="sign-up" />

            {/* Two-Factor Authentication (AAL2) */}
            <Stack.Screen name="mfa-enroll" />
            <Stack.Screen name="mfa-challenge" />

            {/* Fallback Error Screen */}
            <Stack.Screen name="profile-missing" />
        </Stack>
    );
}
