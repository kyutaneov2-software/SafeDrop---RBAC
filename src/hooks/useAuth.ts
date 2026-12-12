/**
 * FILE: src/hooks/useAuth.ts
 *
 * DESCRIPTION:
 * The central state manager for user authentication.
 *
 * RESPONSIBILITIES:
 * 1. Fetches the current Supabase session.
 * 2. Checks the user's MFA state (AAL1 vs AAL2).
 * 3. Fetches the user's profile (role, display name).
 * 4. Handles network retries and race conditions (overlapping requests).
 * 5. Detects "dead sessions" (where the user was deleted from the DB).
 */
import { useEffect, useRef, useState, useCallback } from "react";
import { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { getMfaState } from "@/lib/mfaState";
import { fetchProfile } from "@/lib/profile";
import type { AalLevel, Profile, UserRole } from "@/types/safedrop";

// --- State Definitions ---

interface AuthState {
    session: Session | null;
    aal: AalLevel;
    nextAal: AalLevel;
    role: UserRole | null;
    profile: Profile | null;
    loading: boolean;
}

// A constant used to instantly reset the state when a user signs out.
const SIGNED_OUT: AuthState = {
    session: null,
    aal: "aal1",
    nextAal: "aal1",
    role: null,
    profile: null,
    loading: false,
};

// Configuration for network retries
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 500;

export function useAuth() {
    // ---------------------------------------------------------
    // SECTION 1: State Management
    // ---------------------------------------------------------
    const [state, setState] = useState<AuthState>({
        ...SIGNED_OUT,
        loading: true,
    });

    // `requestId` acts as a mutex. Every time a refresh starts, it increments.
    // This prevents older, slower network requests from overwriting newer,
    // more accurate state updates (a common React race condition).
    const requestId = useRef(0);

    // ---------------------------------------------------------
    // SECTION 2: The Core Refresh Logic
    // ---------------------------------------------------------
    const refresh = useCallback(async (attempt = 0): Promise<void> => {
        const myId = ++requestId.current;
        const isStale = () => myId !== requestId.current;

        // 1. Get the current session
        const {
            data: { session },
        } = await supabase.auth.getSession();
        if (isStale()) return; // Abort if a newer refresh started

        if (!session) {
            setState(SIGNED_OUT);
            return;
        }

        // 2. Check MFA state via our helper function
        const result = await getMfaState();
        if (isStale()) return;

        // 3. Handle MFA lookup failures
        if (!result.ok) {
            // If the database says the user no longer exists, clear the local session
            if (result.reason === "dead-session") {
                await supabase.auth.signOut({ scope: "local" });
                if (!isStale()) setState(SIGNED_OUT);
                return;
            }

            // If it's a network error, retry a few times before giving up
            if (attempt < MAX_RETRIES) {
                setTimeout(() => refresh(attempt + 1), RETRY_DELAY_MS);
                return;
            }

            // Out of retries: default to a safe state so the app doesn't hang forever
            setState({ ...SIGNED_OUT, session, loading: false });
            return;
        }

        const { aal, nextAal } = result.state;

        // 4. Fetch the profile ONLY if authenticated
        let profile: Profile | null = null;
        if (aal === "aal2" || nextAal === "aal1") {
            profile = await fetchProfile(session.user.id);
            if (isStale()) return;
        }

        // 5. Commit the final state
        setState({
            session,
            aal,
            nextAal,
            role: profile?.role ?? null,
            profile,
            loading: false,
        });
    }, []);

    // ---------------------------------------------------------
    // SECTION 3: Lifecycle and Event Listeners
    // ---------------------------------------------------------
    useEffect(() => {
        // Initial fetch on mount
        refresh();

        // Listen for Supabase auth events (login, logout, token refresh)
        const { data: sub } = supabase.auth.onAuthStateChange(() => {
            // CRITICAL: Never call Supabase methods directly inside this callback.
            // It causes a deadlock. Deferring with setTimeout solves this.
            setTimeout(() => refresh(), 0);
        });

        return () => sub.subscription.unsubscribe();
    }, [refresh]);

    return { ...state, refresh };
}
