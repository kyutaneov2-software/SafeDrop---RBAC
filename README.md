
# SafeDrop

SafeDrop is a full-stack IoT solution that bridges the gap between e-commerce deliveries and secure home storage. It features a physical parcel locker powered by an ESP32 microcontroller, integrated with a dual-role mobile application (Customer and Rider) for secure, contactless, and authenticated drop-offs and retrievals.

<!-- ========================================== -->
<!-- SECTION 1: PROJECT ARCHITECTURE            -->
<!-- ========================================== -->

## Tech Stack
- **Mobile App:** React Native (Expo), TypeScript, Expo Router
- **Backend:** Supabase (PostgreSQL, Auth, Edge Functions, Storage, Realtime)
- **Payments:** Stripe (Subscriptions)
- **Hardware:** ESP32 Microcontroller, SG90 Servo Motor (MicroPython)

## Core Features
- **Dual Roles:** Distinct UI and routing for Customers (receivers) and Riders (couriers).
- **Two-Layer Authentication (AAL1 & AAL2):** Secure email/password login combined with TOTP (Google Authenticator) for sensitive actions.
- **Public and Private Deliveries:** Customers can post parcels to a rider pool or generate a private 6-character claim code.
- **Rotating Access Codes:** Secure, single-use codes for unlocking the physical locker.
- **IoT Integration:** The ESP32 polls the database for unlock commands and physically opens the locker via a servo motor.
- **Proof of Delivery:** Riders must upload a photo of the parcel inside the locker before confirming.
- **Push Notifications:** Automated Expo push notifications notify customers instantly upon delivery.
- **Stripe Subscription:** Customers require an active Stripe subscription to create delivery slots.

<!-- ========================================== -->
<!-- SECTION 2: ENVIRONMENT AND INSTALLATION    -->
<!-- ========================================== -->

---

## 1. Environment Setup

### App Configuration (`.env`)
Create a `.env` file in the root of your Expo project with the following keys:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your-stripe-key
```

### Installation
```bash
npm install
npx expo start -c
```

<!-- ========================================== -->
<!-- SECTION 3: BACKEND AND HARDWARE SETUP      -->
<!-- ========================================== -->

---

## 2. Backend Setup (Supabase)

### Database Schema & RLS
Run the master SQL script located in the project documentation to set up:
- `profiles`, `lockers`, `parcels`, `subscriptions`, `unlock_commands` tables.
- Row Level Security (RLS) policies enforcing AAL2 authentication and role isolation.
- Postgres Triggers for push notifications and locker heartbeats.
- `pg_cron` job to mark lockers offline if heartbeats are missed.

### Edge Functions
Deploy the following functions using the Supabase CLI or Dashboard:
1. **`create-checkout`**: Generates a Stripe Checkout session for the customer.
   - *Requires:* `STRIPE_SECRET_KEY`
   - *Verify JWT:* `false` (or `true` if calling from the app with auth headers).
2. **`stripe-webhook`**: Listens for `checkout.session.completed` to activate the subscription.
   - *Requires:* `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
   - *Verify JWT:* `false`

---

## 3. Hardware Setup (ESP32)

### Wiring
- SG90 Signal -> GPIO 13 (D13)
- SG90 VCC -> External 5V Supply
- SG90 GND -> Common Ground with ESP32

### Firmware
1. Open `main.py` in Thonny.
2. Update the `WIFI_SSID`, `WIFI_PASS`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `DEVICE_ID` constants.
3. Flash to the ESP32. The device will automatically poll for unlock commands and send heartbeats every 5 seconds.

<!-- ========================================== -->
<!-- SECTION 4: MAINTENANCE AND TROUBLESHOOTING -->
<!-- ========================================== -->

---

## 4. Useful Database Queries (Maintenance & Cleanup)

When testing the application, you will frequently need to reset the database, clear test users, or wipe stored images. Run these queries in your **Supabase SQL Editor**.

### Complete Reset (Clean Slate)
This sequence safely deletes all data, allowing you to start fresh. (Note: The `subscriptions` and `profiles` tables will cascade delete if `auth.users` are removed).

```sql
-- 1. Delete all parcel data
DELETE FROM public.parcels;

-- 2. Delete all locker data
DELETE FROM public.lockers;

-- 3. Delete all unlock commands
DELETE FROM public.unlock_commands;

-- 4. Delete all authentication users (cascades to public.profiles)
DELETE FROM auth.users;
```

### Reset Specific Roles
If you only want to remove test riders and keep the customers:

```sql
-- Delete all riders and cascade to their profile data
DELETE FROM auth.users 
WHERE raw_user_meta_data->>'role' = 'rider';
```

### Clear Subscriptions Only
If you need to re-test the Stripe checkout flow without deleting the user account:

```sql
DELETE FROM public.subscriptions;
```

### Clear Storage Bucket (Delivery Photos)
Supabase Storage is managed separately from the Postgres tables. To wipe uploaded delivery photos:

1. Go to **Storage** in the Supabase Dashboard.
2. Click on the `delivery-photos` bucket.
3. Select all files/folders and click **Delete**.

*(Alternative SQL method via API is not recommended; always use the Dashboard UI for Storage cleanup).*

### Force Locker Offline / Online
If your ESP32 is unplugged but the database still thinks it is online, you can manually override the state:

```sql
-- Force all lockers offline
UPDATE public.lockers SET is_online = false, last_heartbeat = NULL;
```

### View Active Deliveries
Quickly check what is currently sitting in the pool or assigned to a rider:

```sql
SELECT 
    p.id, 
    p.description, 
    p.status, 
    p.delivery_code, 
    p.delivery_code_is_public,
    l.device_id AS locker,
    c.display_name AS customer
FROM public.parcels p
JOIN public.lockers l ON p.locker_id = l.id
JOIN public.profiles c ON p.customer_id = c.id
WHERE p.status IN ('pool_open', 'assigned', 'in_transit', 'delivered');
```

### Pre-Demo Clean up
Quickly remove all authenticated customer, rider, lockers:

```sql
DO $$
BEGIN
  -- 1. Unassign the locker so it's ready for the new user
  UPDATE public.lockers SET customer_id = NULL WHERE device_id = 'ESP32-001';

  -- 2. Delete all parcels and unlock commands
  DELETE FROM public.parcels;
  DELETE FROM public.unlock_commands;

  -- 3. Delete all auth users (cascades to profiles and subscriptions)
  DELETE FROM auth.users;

  RAISE NOTICE 'Demo environment is clean. Locker is ready to be claimed.';
END $$;
```


## 5. Troubleshooting

- **Stripe Webhook Failing:** Ensure your Stripe webhook endpoint URL points to `.../functions/v1/stripe-webhook` and that the `STRIPE_WEBHOOK_SECRET` matches the signing secret in Stripe.
- **Servo Not Moving:** Check the ESP32 Thonny REPL. If you see `DEVICE_UNKNOWN`, the `DEVICE_ID` in the firmware does not match the `lockers` table. If you see SSL errors, ensure you are using the correct Supabase URL.
- **Push Notifications (Android):** As of Expo SDK 53, Android push notifications do not work in the Expo Go app. You must use a physical iOS device or create a Development Build.
- **RLS Policy Violations:** If the app says "new row violates row-level security policy" (especially during photo upload), ensure the `delivery-photos` bucket has the correct policies for `INSERT` and `SELECT` for authenticated users.
