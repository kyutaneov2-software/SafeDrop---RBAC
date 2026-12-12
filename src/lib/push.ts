/**
 * FILE: src/lib/push.ts
 *
 * DESCRIPTION:
 * Handles the registration of Expo Push Notifications.
 *
 * RESPONSIBILITIES:
 * 1. Request user permissions for notifications.
 * 2. Configure the Android notification channel.
 * 3. Generate the unique push token and save it to the user's profile.
 */
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { supabase } from "@/lib/supabase";

// ---------------------------------------------------------
// SECTION 1: Notification Handler
// ---------------------------------------------------------
// Tells the app how to handle a notification if it arrives while app is open
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
    }),
});

// ---------------------------------------------------------
// SECTION 2: Registration Logic
// ---------------------------------------------------------
export async function registerForPushNotificationsAsync(userId: string) {
    let token;

    // Android requires a specific channel setup
    if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("default", {
            name: "default",
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: "#0ea5e9",
        });
    }

    // Push notifications only work on physical devices
    if (Device.isDevice) {
        const { status: existingStatus } =
            await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        // Request permission if not already granted
        if (existingStatus !== "granted") {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }

        if (finalStatus !== "granted") {
            console.log("Failed to get push token for push notification!");
            return;
        }

        // Get the Expo Push Token
        token = (
            await Notifications.getExpoPushTokenAsync({
                projectId: Constants.expoConfig?.extra?.eas?.projectId,
            })
        ).data;

        // Save it to the user's profile in Supabase so Postgres can trigger pushes
        await supabase
            .from("profiles")
            .update({ expo_push_token: token })
            .eq("id", userId);
    } else {
        console.log("Must use physical device for Push Notifications");
    }

    return token;
}
