/**
 * src/constants/theme.ts
 *
 * SafeDrop Design System
 * This file contains the core design tokens for the application.
 * Using a centralized theme ensures consistency across iOS and Android,
 * and makes future branding updates easy to implement.
 */

export const Colors = {
    // Signature Blue Theme
    primary: "#0A66C2", // Main brand color
    primaryLight: "#E8F0FE", // Backgrounds for primary elements
    primaryDark: "#004182", // Pressed states

    // Neutrals
    background: "#F8FAFC", // App background
    surface: "#FFFFFF", // Cards and modals
    text: "#0F172A", // Primary text
    textMuted: "#64748B", // Secondary text

    // Status Colors
    success: "#10B981",
    danger: "#EF4444",
    warning: "#F59E0B",

    // UI Elements
    border: "#E2E8F0",
    inputBackground: "#F1F5F9",
};

export const Spacing = {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
};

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
