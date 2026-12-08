// src/hooks/useRole.ts
import { useAuth } from "./useAuth";
import type { UserRole } from "@/types/safedrop";

export type RouteDecision =
    | { kind: "loading" }
    | { kind: "sign-in" }
    | { kind: "mfa-enroll" }
    | { kind: "mfa-challenge" }
    | { kind: "customer" }
    | { kind: "rider" }
    | { kind: "profile-missing" };

export function useRoleDecision(): RouteDecision {
    const { session, aal, nextAal, role, loading } = useAuth();

    if (loading) return { kind: "loading" };
    if (!session) return { kind: "sign-in" };

    // No verified TOTP factor → force enrollment
    if (nextAal === "aal1") return { kind: "mfa-enroll" };

    // Verified factor exists but this session hasn't passed the challenge
    if (nextAal === "aal2" && aal !== "aal2") return { kind: "mfa-challenge" };

    // Fully authenticated at AAL2
    if (!role) return { kind: "profile-missing" };
    return { kind: role as UserRole };
}
