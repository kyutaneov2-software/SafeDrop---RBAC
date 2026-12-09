/**
 * src/hooks/useAuth.ts
 *
 * Session + MFA + profile state. Guards against overlapping refreshes,
 * retries temporary MFA lookup failures, and signs out locally when the
 * saved session belongs to a user that no longer exists.
 */
import { useEffect, useRef, useState, useCallback } from "react";
import { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { getMfaState } from "@/lib/mfaState";
import { fetchProfile } from "@/lib/profile";
import type { AalLevel, Profile, UserRole } from "@/types/safedrop";

interface AuthState {
    session: Session | null;
    aal: AalLevel;
    nextAal: AalLevel;
    role: UserRole | null;
    profile: Profile | null;
    loading: boolean;
}

const SIGNED_OUT: AuthState = {
    session: null,
    aal: "aal1",
    nextAal: "aal1",
    role: null,
    profile: null,
    loading: false,
};

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 500;

export function useAuth() {
    const [state, setState] = useState<AuthState>({
        ...SIGNED_OUT,
        loading: true,
    });
    const requestId = useRef(0);

    const refresh = useCallback(async (attempt = 0): Promise<void> => {
        const myId = ++requestId.current;
        const isStale = () => myId !== requestId.current;

        const {
            data: { session },
        } = await supabase.auth.getSession();
        if (isStale()) return;

        if (!session) {
            setState(SIGNED_OUT);
            return;
        }

        const result = await getMfaState();
        if (isStale()) return;

        if (!result.ok) {
            // Saved session points at a deleted user: clear it locally
            // (no server call) and show the sign-in screen.
            if (result.reason === "dead-session") {
                await supabase.auth.signOut({ scope: "local" });
                if (!isStale()) setState(SIGNED_OUT);
                return;
            }

            // Temporary failure: retry, don't guess.
            if (attempt < MAX_RETRIES) {
                setTimeout(() => refresh(attempt + 1), RETRY_DELAY_MS);
                return;
            }
            // Out of retries: never leave the app on the spinner.
            setState({ ...SIGNED_OUT, session, loading: false });
            return;
        }

        const { aal, nextAal } = result.state;

        let profile: Profile | null = null;
        if (aal === "aal2" || nextAal === "aal1") {
            profile = await fetchProfile(session.user.id);
            if (isStale()) return;
        }

        setState({
            session,
            aal,
            nextAal,
            role: profile?.role ?? null,
            profile,
            loading: false,
        });
    }, []);

    useEffect(() => {
        refresh();

        const { data: sub } = supabase.auth.onAuthStateChange(() => {
            // Never call supabase directly inside this callback; defer it.
            setTimeout(() => refresh(), 0);
        });

        return () => sub.subscription.unsubscribe();
    }, [refresh]);

    return { ...state, refresh };
}
