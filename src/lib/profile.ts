/**
 * FILE: src/lib/profile.ts
 *
 * DESCRIPTION:
 * Fetches the user's public profile data from the database.
 *
 * RESPONSIBILITIES:
 * Safely query the 'profiles' table and return the role and display name.
 */
import { supabase } from "@/lib/supabase";
import type { Profile } from "@/types/safedrop";

export async function fetchProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await supabase
        .from("profiles")
        .select("id, role, display_name, expo_push_token")
        .eq("id", userId)
        .single();

    if (error) {
        console.warn("profile fetch failed", error.message);
        return null;
    }
    return data as Profile;
}
