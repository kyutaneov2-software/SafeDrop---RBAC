// src/types/safedrop.ts
export type UserRole = 'customer' | 'rider';

export type ParcelStatus =
  | 'pool_open' | 'assigned' | 'in_transit'
  | 'delivered' | 'retrieved' | 'cancelled';

export interface Profile {
  id: string;
  role: UserRole;
  display_name: string | null;
  expo_push_token: string | null;
}

export type AalLevel = 'aal1' | 'aal2';