/**
 * FILE: src/lib/mfaState.ts
 *
 * DESCRIPTION:
 * A utility to safely determine the user's Multi-Factor Authentication state.
 *
 * RESPONSIBILITIES:
 * 1. Fetch AAL levels and registered factors.
 * 2. Distinguish between temporary network errors and dead sessions.
 * 3. Prevent the app from incorrectly assuming a user is unenrolled.
 */
import { supabase } from "@/lib/supabase";
import type { AalLevel } from "@/types/safedrop";

export type MfaState = {
    aal: AalLevel;
    nextAal: AalLevel;
};

export type MfaResult =
    | { ok: true; state: MfaState }
    | { ok: false; reason: "dead-session" | "error" };

// ---------------------------------------------------------
// SECTION 1: Error Helpers
// ---------------------------------------------------------
function isDeadSession(message?: string): boolean {
    if (!message) return false;
    const m = message.toLowerCase();
    return (
        m.includes("sub claim") ||
        m.includes("user does not exist") ||
        m.includes("user not found")
    );
}

// ---------------------------------------------------------
// SECTION 2: Core Logic
// ---------------------------------------------------------
export async function getMfaState(): Promise<MfaResult> {
    // Fetch AAL and factors concurrently
    const [aalRes, factorsRes] = await Promise.all([
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        supabase.auth.mfa.listFactors(),
    ]);

    const err = aalRes.error ?? factorsRes.error;
    if (err) {
        console.warn("MFA lookup failed", err.message);
        return {
            ok: false,
            reason: isDeadSession(err.message) ? "dead-session" : "error",
        };
    }

    // Check if the user has a verified TOTP factor
    const hasVerifiedTotp = (factorsRes.data?.all ?? []).some(
        (f) => f.factor_type === "totp" && f.status === "verified",
    );

    const aal = (aalRes.data?.currentLevel ?? "aal1") as AalLevel;
    let nextAal = (aalRes.data?.nextLevel ?? "aal1") as AalLevel;

    // Verified factor exists -> always force the challenge screen.
    if (hasVerifiedTotp) nextAal = "aal2";

    return { ok: true, state: { aal, nextAal } };
}
