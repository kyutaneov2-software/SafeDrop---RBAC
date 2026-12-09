/**
 * src/lib/profile.ts
 *
 * Fetches a user's profile row.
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
