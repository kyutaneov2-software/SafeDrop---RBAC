// src/app/_layout.tsx
import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { useRoleDecision } from "@/hooks/useRole";
import { useAuth } from "@/hooks/useAuth";
import { registerForPushNotificationsAsync } from "@/lib/push";

export default function RootLayout() {
    const { session, aal } = useAuth();
    const decision = useRoleDecision();
    const router = useRouter();
    const segments = useSegments();

    useEffect(() => {
        if (session?.user && aal === 'aal2') {
          registerForPushNotificationsAsync(session.user.id);
        }
      }, [session, aal]);

    useEffect(() => {
        if (decision.kind === "loading") return;

        const inAuthGroup = segments[0] === "(auth)";
        const inCustomerGroup = segments[0] === "(customer)";
        const inRiderGroup = segments[0] === "(rider)";
        const authScreen = segments[1];

        switch (decision.kind) {
            case "sign-in": {
                // Both sign-in and sign-up live under (auth). Allow both.
                const allowed =
                    inAuthGroup &&
                    (authScreen === "sign-in" || authScreen === "sign-up");
                if (!allowed) router.replace("/(auth)/sign-in");
                break;
            }
            case "mfa-enroll":
                if (!(inAuthGroup && authScreen === "mfa-enroll"))
                    router.replace("/(auth)/mfa-enroll");
                break;
            case "mfa-challenge":
                if (!(inAuthGroup && authScreen === "mfa-challenge"))
                    router.replace("/(auth)/mfa-challenge");
                break;
            case "customer":
                if (!inCustomerGroup) router.replace("/(customer)/(tabs)/home");
                break;
            case "rider":
                if (!inRiderGroup) router.replace("/(rider)/(tabs)/pool");
                break;
            case "profile-missing":
                if (!(inAuthGroup && authScreen === "profile-missing"))
                    router.replace("/(auth)/profile-missing");
                break;
        }
    }, [decision, segments, router]);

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

    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(customer)" />
            <Stack.Screen name="(rider)" />
        </Stack>
    );
}
