/**
 * FILE: src/lib/parcels.ts
 *
 * DESCRIPTION:
 * The core business logic and database interface for Parcel management.
 *
 * RESPONSIBILITIES:
 * 1. Interact with Supabase Postgres via standard selects and RPCs.
 * 2. Handle file uploads to Supabase Storage.
 * 3. Standardize error handling for the UI layer.
 */
import { supabase } from "@/lib/supabase";
import { File } from "expo-file-system";
import { decode } from "base64-arraybuffer";

// ---------------------------------------------------------
// SECTION 1: Type Definitions & Error Handling
// ---------------------------------------------------------

export type PoolParcel = {
    id: string;
    locker_id: string;
    description: string | null;
    expected_date: string | null;
    created_at: string;
};

export type ClaimedParcel = {
    id: string;
    locker_id: string;
    status: "assigned" | "in_transit" | "delivered";
    description: string | null;
    expected_date: string | null;
    delivery_code: string | null;
    photo_url: string | null;
    delivered_at: string | null;
    lockers?: { is_online: boolean } | null;
};

export type CustomerParcel = {
    id: string;
    locker_id: string;
    status:
        | "pool_open"
        | "assigned"
        | "in_transit"
        | "delivered"
        | "retrieved"
        | "cancelled";
    description: string | null;
    expected_date: string | null;
    delivery_code: string | null;
    delivery_code_is_public: boolean;
    photo_url: string | null;
    delivered_at: string | null;
    retrieved_at: string | null;
    created_at: string;
};

export class RpcError extends Error {
    constructor(
        public code: string,
        message: string,
    ) {
        super(message);
    }
}

// Standardizes database errors into predictable codes for the UI to catch
function raiseFromError(e: any): never {
    const msg: string = e?.message ?? "Unknown error";
    if (msg.includes("AAL2_REQUIRED")) throw new RpcError("AAL2_REQUIRED", msg);
    if (msg.includes("PARCEL_NOT_AVAILABLE"))
        throw new RpcError("PARCEL_NOT_AVAILABLE", msg);
    if (msg.includes("NOT_AUTHORIZED"))
        throw new RpcError("NOT_AUTHORIZED", msg);
    if (msg.includes("DROP_NOT_ALLOWED"))
        throw new RpcError("DROP_NOT_ALLOWED", msg);
    if (msg.includes("PHOTO_REQUIRED"))
        throw new RpcError("PHOTO_REQUIRED", msg);
    throw new RpcError("UNKNOWN", msg);
}

// ---------------------------------------------------------
// SECTION 2: Rider Queries & Actions
// ---------------------------------------------------------

export async function listPool(): Promise<PoolParcel[]> {
    const { data, error } = await supabase.rpc("list_available_parcels");
    if (error) raiseFromError(error);
    return (data ?? []) as PoolParcel[];
}

export async function claimParcel(parcelId: string): Promise<ClaimedParcel> {
    const { data, error } = await supabase.rpc("claim_parcel", {
        p_parcel_id: parcelId,
    });
    if (error) raiseFromError(error);
    return data as ClaimedParcel;
}

export async function listAssigned(): Promise<ClaimedParcel[]> {
    const { data, error } = await supabase
        .from("parcels")
        .select(
            "id, locker_id, status, description, expected_date, delivery_code, photo_url, delivered_at",
        )
        .in("status", ["assigned", "in_transit"])
        .order("created_at", { ascending: true });
    if (error) raiseFromError(error);
    return (data ?? []) as ClaimedParcel[];
}

export async function claimParcelByCode(code: string): Promise<ClaimedParcel> {
    const { data, error } = await supabase.rpc("claim_parcel_by_code", {
        p_code: code,
    });
    if (error) raiseFromError(error);
    return data as ClaimedParcel;
}

// ---------------------------------------------------------
// SECTION 3: Shared Queries
// ---------------------------------------------------------

export async function getParcel(parcelId: string): Promise<ClaimedParcel> {
    const { data, error } = await supabase
        .from("parcels")
        .select(
            `
            id, locker_id, status, description, expected_date, 
            delivery_code, photo_url, delivered_at,
            lockers ( is_online )
        `,
        )
        .eq("id", parcelId)
        .single();
    if (error) raiseFromError(error);
    return data as unknown as ClaimedParcel;
}

// ---------------------------------------------------------
// SECTION 4: Hardware & IoT Interaction
// ---------------------------------------------------------

export async function requestUnlock(parcelId: string): Promise<void> {
    // Inserts a row into unlock_commands which the ESP32 polls for
    const { error } = await supabase.rpc("request_unlock", {
        p_parcel_id: parcelId,
    });
    if (error) raiseFromError(error);
}

// ---------------------------------------------------------
// SECTION 5: Delivery Confirmation
// ---------------------------------------------------------

export async function uploadPhotoAndConfirmDrop(
    parcelId: string,
    riderId: string,
    photoUri: string,
): Promise<void> {
    const path = `${riderId}/${parcelId}.jpg`;

    try {
        // 1. Read local image as base64
        const file = new File(photoUri);
        const base64 = await file.base64();

        // 2. Convert base64 to ArrayBuffer (Supabase Storage requirement)
        const arrayBuffer = decode(base64);

        // 3. Upload to the private bucket
        const { error: upErr } = await supabase.storage
            .from("delivery-photos")
            .upload(path, arrayBuffer, { contentType: "image/jpeg" });

        if (upErr) throw upErr;

        // 4. Mark parcel as delivered and save the path
        const { error: rpcErr } = await supabase.rpc("confirm_drop", {
            p_parcel_id: parcelId,
            p_photo_url: path,
        });

        if (rpcErr) raiseFromError(rpcErr);
    } catch (e: any) {
        raiseFromError(e);
    }
}

// ---------------------------------------------------------
// SECTION 6: Customer Queries & Actions
// ---------------------------------------------------------

export async function createExpectedParcel(input: {
    description: string;
    expectedDate: string | null;
    makePublic: boolean;
}): Promise<CustomerParcel> {
    const { data, error } = await supabase.rpc("expect_parcel", {
        p_description: input.description,
        p_expected_date: input.expectedDate,
        p_public: input.makePublic,
    });
    if (error) raiseFromError(error);
    return data as CustomerParcel;
}

export async function listCustomerParcels(): Promise<CustomerParcel[]> {
    const { data, error } = await supabase
        .from("parcels")
        .select(
            "id, locker_id, status, description, expected_date, delivery_code, delivery_code_is_public, photo_url, delivered_at, retrieved_at, created_at",
        )
        .order("created_at", { ascending: false });
    if (error) raiseFromError(error);
    return (data ?? []) as CustomerParcel[];
}

export async function getCustomerParcel(id: string): Promise<CustomerParcel> {
    const { data, error } = await supabase
        .from("parcels")
        .select(
            "id, locker_id, status, description, expected_date, delivery_code, delivery_code_is_public, photo_url, delivered_at, retrieved_at, created_at",
        )
        .eq("id", id)
        .single();
    if (error) raiseFromError(error);
    return data as CustomerParcel;
}

export async function confirmRetrieve(id: string): Promise<void> {
    const { error } = await supabase.rpc("confirm_retrieve", {
        p_parcel_id: id,
    });
    if (error) raiseFromError(error);
}

// ---------------------------------------------------------
// SECTION 7: Utilities
// ---------------------------------------------------------

export async function getLockerStatus(): Promise<{
    id: string;
    device_id: string;
    is_online: boolean;
    last_heartbeat: string | null;
} | null> {
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
        .from("lockers")
        .select("id, device_id, is_online, last_heartbeat")
        .eq("customer_id", user.id)
        .maybeSingle();

    if (error) raiseFromError(error);
    return data;
}

export async function signedPhotoUrl(path: string): Promise<string | null> {
    // Generates a secure, temporary URL to view a private image
    const { data, error } = await supabase.storage
        .from("delivery-photos")
        .createSignedUrl(path, 60 * 5); // Valid for 5 minutes

    if (error) {
        console.error("Signed URL failed:", error.message);
        return null;
    }

    return data?.signedUrl ?? null;
}
