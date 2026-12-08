// src/lib/push.ts
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { supabase } from "@/lib/supabase";

// Tells the app how to handle a notification if it arrives while the app is open
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true, // Keep for older devices
        shouldShowBanner: true, // New API requirement
        shouldShowList: true, // New API requirement
        shouldPlaySound: true,
        shouldSetBadge: false,
    }),
});

export async function registerForPushNotificationsAsync(userId: string) {
    let token;

    if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("default", {
            name: "default",
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: "#0ea5e9",
        });
    }

    if (Device.isDevice) {
        const { status: existingStatus } =
            await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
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

        // Save it to the user's profile in Supabase
        await supabase
            .from("profiles")
            .update({ expo_push_token: token })
            .eq("id", userId);
    } else {
        console.log("Must use physical device for Push Notifications");
    }

    return token;
}
