/**
 * FILE: src/app/_layout.tsx
 * 
 * DESCRIPTION:
 * This is the root layout for the entire SafeDrop application. It acts as
 * the global gatekeeper for routing and authentication.
 * 
 * RESPONSIBILITIES:
 * 1. Initializes the authentication state (AAL1 and AAL2).
 * 2. Registers the device for push notifications (only when fully authenticated).
 * 3. Intercepts navigation to ensure users are routed to the correct
 *    screens based on their role (Customer/Rider) and auth status.
 */
import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { useRoleDecision } from "@/hooks/useRole";
import { useAuth } from "@/hooks/useAuth";
import { registerForPushNotificationsAsync } from "@/lib/push";

export default function RootLayout() {
    // ---------------------------------------------------------
    // SECTION 1: State Management and Hooks
    // ---------------------------------------------------------
    // Extract the current session and Authenticator Assurance Level (AAL).
    // `aal` will be 'aal1' (basic login) or 'aal2' (MFA verified).
    const { session, aal } = useAuth();
    
    // Determine the correct route destination based on auth state and role.
    const decision = useRoleDecision();
    
    // Router utilities to execute redirects and read the current URL path.
    const router = useRouter();
    const segments = useSegments();

    // ---------------------------------------------------------
    // SECTION 2: Push Notification Registration
    // ---------------------------------------------------------
    // We only request push tokens after the user reaches 'aal2' to ensure
    // high security for the device. This runs whenever the auth state changes.
    useEffect(() => {
        if (session?.user && aal === "aal2") {
            registerForPushNotificationsAsync(session.user.id);
        }
    }, [session, aal]);

    // ---------------------------------------------------------
    // SECTION 3: Global Routing Guard
    // ---------------------------------------------------------
    // This effect acts as a traffic cop. It listens to the `decision` object
    // and immediately forces a redirect if the user is on the wrong screen.
    useEffect(() => {
        // Do nothing while the auth state is still loading.
        if (decision.kind === "loading") return;

        // Determine the user's current location in the app.
        const inAuthGroup = segments[0] === "(auth)";
        const inCustomerGroup = segments[0] === "(customer)";
        const inRiderGroup = segments[0] === "(rider)";
        const authScreen = segments[1];

        switch (decision.kind) {
            case "sign-in": {
                // Allow the user to access both sign-in and sign-up screens.
                // If they are anywhere else, redirect them back to sign-in.
                const allowed =
                    inAuthGroup &&
                    (authScreen === "sign-in" || authScreen === "sign-up");
                if (!allowed) router.replace("/(auth)/sign-in");
                break;
            }
            case "mfa-enroll":
                // Force the user to the enrollment screen.
                if (!(inAuthGroup && authScreen === "mfa-enroll"))
                    router.replace("/(auth)/mfa-enroll");
                break;
            case "mfa-challenge":
                // Force the user to enter their 6-digit code.
                if (!(inAuthGroup && authScreen === "mfa-challenge"))
                    router.replace("/(auth)/mfa-challenge");
                break;
            case "customer":
                // Route the user to the Customer dashboard.
                if (!inCustomerGroup) router.replace("/(customer)/(tabs)/home");
                break;
            case "rider":
                // Route the user to the Rider dashboard.
                if (!inRiderGroup) router.replace("/(rider)/(tabs)/pool");
                break;
            case "profile-missing":
                // Handle the edge case where the database profile failed to create.
                if (!(inAuthGroup && authScreen === "profile-missing"))
                    router.replace("/(auth)/profile-missing");
                break;
        }
    }, [decision, segments, router]);

    // ---------------------------------------------------------
    // SECTION 4: Render
    // ---------------------------------------------------------
    // Show a loading spinner while checking the session to prevent a flash
    // of the wrong screen.
    if (decision.kind === "loading") {
        return (
            <View
                style={{
                    flex: 1,
                    alignItems: "center",
                    justifyContent: "center",
                }}
            >
                <ActivityIndicator />
            </View>
        );
    }

    // Once loaded, render the main navigation stack.
    // headerShown is false globally because individual tab layouts handle their own headers.
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(customer)" />
            <Stack.Screen name="(rider)" />
        </Stack>
    );
}