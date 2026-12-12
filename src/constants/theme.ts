/**
 * FILE: src/constants/theme.ts
 *
 * DESCRIPTION:
 * The central Design System for the SafeDrop application.
 *
 * RESPONSIBILITIES:
 * 1. Defines the signature color palette (Blue theme).
 * 2. Standardizes spacing (margins, paddings) to ensure consistent UI.
 * 3. Standardizes typography (font sizes, weights).
 * 4. Defines reusable shadow styles for elevated surfaces (cards).
 *
 * This approach ensures that if the branding changes, you only update
 * the values in this single file rather than hunting through every screen.
 */

export const Colors = {
    // --- Signature Blue Theme ---
    primary: "#0A66C2", // Main brand color used for buttons, active states
    primaryLight: "#E8F0FE", // Background for primary elements (e.g., active tabs)
    primaryDark: "#004182", // Pressed states or dark contrast

    // --- Neutrals ---
    background: "#F8FAFC", // Global app background (very light gray/blue)
    surface: "#FFFFFF", // Card backgrounds, modals, input backgrounds
    text: "#0F172A", // Primary text color (dark slate)
    textMuted: "#64748B", // Secondary text color (gray)

    // --- Status Colors ---
    success: "#10B981", // Green, for active/online states
    danger: "#EF4444", // Red, for errors/offline states
    warning: "#F59E0B", // Amber, for alerts

    // --- UI Elements ---
    border: "#E2E8F0", // Standard border color for cards and inputs
    inputBackground: "#F1F5F9", // Slightly darker gray for input fields
};

/**
 * SPACING SCALE
 * Standardizes margins and paddings across the app.
 * Using a scale (4, 8, 16, 24...) ensures a harmonious layout.
 */
export const Spacing = {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
};

/**
 * TYPOGRAPHY SCALE
 * Defines standard font styles to avoid inline font-size declarations.
 */
export const Typography = {
    h1: { fontSize: 32, fontWeight: "700" as const, color: Colors.text },
    h2: { fontSize: 24, fontWeight: "600" as const, color: Colors.text },
    h3: { fontSize: 18, fontWeight: "600" as const, color: Colors.text },
    body: { fontSize: 16, fontWeight: "400" as const, color: Colors.text },
    bodyBold: { fontSize: 16, fontWeight: "600" as const, color: Colors.text },
    caption: {
        fontSize: 13,
        fontWeight: "400" as const,
        color: Colors.textMuted,
    },
};

/**
 * SHADOWS
 * Standardized drop shadows for cards and elevated components.
 * Note: Android uses 'elevation', while iOS uses 'shadow' properties.
 * Providing both ensures cross-platform consistency.
 */
export const Shadows = {
    sm: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
    },
    md: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 4,
    },
};
