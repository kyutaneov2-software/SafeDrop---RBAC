/**
 * FILE: src/lib/supabase.ts
 *
 * DESCRIPTION:
 * Initializes and exports the singleton Supabase client.
 *
 * RESPONSIBILITIES:
 * 1. Load environment variables for the Supabase URL and Anon Key.
 * 2. Configure session persistence using AsyncStorage.
 * 3. Ensure the app fails loudly if environment variables are missing.
 */
import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

// ---------------------------------------------------------
// SECTION 1: Environment Variables
// ---------------------------------------------------------
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
        "Missing Supabase env vars. Add EXPO_PUBLIC_SUPABASE_URL and " +
            "EXPO_PUBLIC_SUPABASE_ANON_KEY to .env, then restart with: npx expo start -c",
    );
}

// ---------------------------------------------------------
// SECTION 2: Client Creation
// ---------------------------------------------------------
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        // Store the session locally on the device
        storage: AsyncStorage,
        // Automatically refresh the JWT before it expires
        autoRefreshToken: true,
        // Keep the user logged in between app restarts
        persistSession: true,
        // We do not use deep linking for auth, so disable this
        detectSessionInUrl: false,
    },
});
