/**
 * FILE: src/hooks/useRole.ts
 *
 * DESCRIPTION:
 * A pure routing calculator.
 *
 * RESPONSIBILITIES:
 * Takes the state provided by `useAuth` and converts it into a single,
 * explicit routing instruction (a `RouteDecision`). This prevents the UI
 * from having to guess or combine multiple auth checks.
 */
import { useAuth } from "./useAuth";
import type { UserRole } from "@/types/safedrop";

// --- Type Definitions ---

// This union type forces the UI to handle every possible authentication state.
export type RouteDecision =
    | { kind: "loading" }
    | { kind: "sign-in" }
    | { kind: "mfa-enroll" }
    | { kind: "mfa-challenge" }
    | { kind: "customer" }
    | { kind: "rider" }
    | { kind: "profile-missing" };

export function useRoleDecision(): RouteDecision {
    // Consume the central auth state
    const { session, aal, nextAal, role, loading } = useAuth();

    // ---------------------------------------------------------
    // SECTION 1: The Decision Tree
    // ---------------------------------------------------------

    // 1. Wait for the auth state to load
    if (loading) return { kind: "loading" };

    // 2. No session means the user is logged out
    if (!session) return { kind: "sign-in" };

    // 3. No verified TOTP factor exists. Force enrollment.
    if (nextAal === "aal1") return { kind: "mfa-enroll" };

    // 4. A verified factor exists, but the session hasn't been elevated yet.
    if (nextAal === "aal2" && aal !== "aal2") return { kind: "mfa-challenge" };

    // 5. The user is fully authenticated (AAL2) but has no role/profile record
    if (!role) return { kind: "profile-missing" };

    // 6. Success. Route based on the database role.
    return { kind: role as UserRole };
}
