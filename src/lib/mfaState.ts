/**
 * src/lib/mfaState.ts
 *
 * Reads the user's MFA state. Never confuses "lookup failed" with
 * "not enrolled":
 *   - ok:true            -> state is reliable
 *   - reason "dead-session" -> saved session points at a user that no
 *                              longer exists (retrying is pointless)
 *   - reason "error"     -> temporary failure, safe to retry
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

function isDeadSession(message?: string): boolean {
    if (!message) return false;
    const m = message.toLowerCase();
    return (
        m.includes("sub claim") ||
        m.includes("user does not exist") ||
        m.includes("user not found")
    );
}

export async function getMfaState(): Promise<MfaResult> {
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

    const hasVerifiedTotp = (factorsRes.data?.all ?? []).some(
        (f) => f.factor_type === "totp" && f.status === "verified",
    );

    const aal = (aalRes.data?.currentLevel ?? "aal1") as AalLevel;
    let nextAal = (aalRes.data?.nextLevel ?? "aal1") as AalLevel;

    // Verified factor exists -> always force the challenge screen.
    if (hasVerifiedTotp) nextAal = "aal2";

    return { ok: true, state: { aal, nextAal } };
}
