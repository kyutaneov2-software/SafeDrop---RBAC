/**
 * FILE: src/types/safedrop.ts
 *
 * DESCRIPTION:
 * Centralized TypeScript type definitions for the SafeDrop application.
 *
 * RESPONSIBILITIES:
 * 1. Enforce strict typing for user roles and parcel states.
 * 2. Define the shape of database records (like Profiles) for use in the UI.
 * 3. Define the Authenticator Assurance Levels (AAL) used during the MFA flow.
 *
 * WHY IT EXISTS:
 * By defining these types in one place, we ensure that if the database schema
 * changes (e.g., adding a new parcel status), TypeScript will immediately
 * flag every file in the app that needs to be updated.
 */

// ---------------------------------------------------------
// SECTION 1: User and Auth Types
// ---------------------------------------------------------

// Defines the two distinct actors in the system
export type UserRole = "customer" | "rider";

// Defines the security levels. AAL1 is basic login, AAL2 requires TOTP
export type AalLevel = "aal1" | "aal2";

// Defines the shape of the user's public profile data
export interface Profile {
    id: string;
    role: UserRole;
    display_name: string | null;
    expo_push_token: string | null;
}

// ---------------------------------------------------------
// SECTION 2: Parcel State Machine
// ---------------------------------------------------------

// Defines every possible state a parcel can be in during its lifecycle
export type ParcelStatus =
    | "pool_open" // Created by customer, waiting for rider
    | "assigned" // Claimed by a rider
    | "in_transit" // Rider is on the way
    | "delivered" // Inside the locker
    | "retrieved" // Picked up by the customer
    | "cancelled"; // Cancelled by the customer
