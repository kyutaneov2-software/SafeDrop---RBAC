// src/hooks/useAuth.ts
import { useEffect, useState, useCallback } from "react";
import { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { AalLevel, Profile, UserRole } from "@/types/safedrop";

interface AuthState {
    session: Session | null;
    aal: AalLevel; // current assurance level from JWT
    nextAal: AalLevel; // 'aal2' means user has TOTP but hasn't verified yet
    role: UserRole | null;
    profile: Profile | null;
    loading: boolean; // true until initial session + role resolved
}

export function useAuth() {
    const [state, setState] = useState<AuthState>({
        session: null,
        aal: "aal1",
        nextAal: "aal1",
        role: null,
        profile: null,
        loading: true,
    });

    const loadProfile = useCallback(
        async (userId: string): Promise<Profile | null> => {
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
        },
        [],
    );

    const refresh = useCallback(async () => {
        // 1. Get the current session
        const {
            data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
            setState({
                session: null,
                aal: "aal1",
                nextAal: "aal1",
                role: null,
                profile: null,
                loading: false,
            });
            return;
        }

        // 2. Read AAL from the MFA API (uses the JWT's `aal` claim under the hood)
        const { data: aalData } =
            await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        const aal = (aalData?.currentLevel ?? "aal1") as AalLevel;
        const nextAal = (aalData?.nextLevel ?? "aal1") as AalLevel;

        // 3. Only load the profile when fully authenticated (AAL2 or no TOTP enrolled)
        //    The `profiles` SELECT policy requires the user's own row, which is fine at AAL1,
        //    but we skip the extra round-trip until MFA is done to keep routing simple.
        let profile: Profile | null = null;
        if (aal === "aal2" || nextAal === "aal1") {
            profile = await loadProfile(session.user.id);
        }

        setState({
            session,
            aal,
            nextAal,
            role: profile?.role ?? null,
            profile,
            loading: false,
        });
    }, [loadProfile]);

    useEffect(() => {
        refresh();

        // Supabase emits SIGNED_IN, TOKEN_REFRESHED, MFA_CHALLENGE_VERIFIED, SIGNED_OUT
        const { data: sub } = supabase.auth.onAuthStateChange((event) => {
            // Re-fetch on every transition so `aal` stays accurate after MFA verify
            refresh();
        });

        return () => sub.subscription.unsubscribe();
    }, [refresh]);

    return { ...state, refresh };
}
