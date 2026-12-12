/**
 * FILE: src/components/ui/Button.tsx
 *
 * DESCRIPTION:
 * A highly reusable, cross-platform button component.
 *
 * RESPONSIBILITIES:
 * 1. Provides multiple visual variants (primary, outline, ghost, danger).
 * 2. Handles loading states (displays an ActivityIndicator).
 * 3. Handles disabled states (prevents clicks, reduces opacity).
 * 4. Supports optional left-side SVG icons.
 */
import React from "react";
import {
    Pressable,
    Text,
    ActivityIndicator,
    StyleSheet,
    ViewStyle,
    TextStyle,
} from "react-native";
import { Colors, Spacing, Typography } from "@/constants/theme";

// --- Prop Definitions ---
interface ButtonProps {
    title: string;
    onPress: () => void;
    variant?: "primary" | "outline" | "ghost" | "danger";
    loading?: boolean;
    disabled?: boolean;
    style?: ViewStyle;
    icon?: React.ReactNode;
}

export function Button({
    title,
    onPress,
    variant = "primary",
    loading = false,
    disabled = false,
    style,
    icon,
}: ButtonProps) {
    // A button is disabled if either 'disabled' is true OR it is currently loading.
    const isDisabled = disabled || loading;

    // ---------------------------------------------------------
    // SECTION 1: Style Resolvers
    // ---------------------------------------------------------

    // Resolves the background and border styles based on the variant
    const getVariantStyle = (): ViewStyle => {
        if (variant === "outline")
            return {
                backgroundColor: "transparent",
                borderWidth: 1,
                borderColor: Colors.border,
            };
        if (variant === "ghost") return { backgroundColor: "transparent" };
        if (variant === "danger") return { backgroundColor: Colors.danger };
        return { backgroundColor: Colors.primary }; // Default 'primary'
    };

    // Resolves the text color based on the variant (dark text for light backgrounds)
    const getTextStyle = (): TextStyle => {
        if (variant === "outline" || variant === "ghost")
            return { color: Colors.text };
        return { color: Colors.surface }; // White text for solid backgrounds
    };

    // ---------------------------------------------------------
    // SECTION 2: Render Component
    // ---------------------------------------------------------
    return (
        <Pressable
            onPress={onPress}
            disabled={isDisabled}
            style={({ pressed }) => [
                styles.button,
                getVariantStyle(),
                // Apply disabled styling (opacity) if needed
                isDisabled && styles.disabled,
                // Add a subtle fade effect when the user presses the button
                pressed && !isDisabled && { opacity: 0.8 },
                style,
            ]}
        >
            {loading ? (
                // Show a spinner if loading
                <ActivityIndicator color={getTextStyle().color} />
            ) : (
                <>
                    {/* Render the icon if provided */}
                    {icon}
                    {/* Render the button text */}
                    <Text
                        style={[
                            styles.text,
                            getTextStyle(),
                            // Apply margin only if an icon exists next to the text
                            icon ? { marginLeft: Spacing.sm } : undefined,
                        ]}
                    >
                        {title}
                    </Text>
                </>
            )}
        </Pressable>
    );
}

// ---------------------------------------------------------
// SECTION 3: Styles
// ---------------------------------------------------------
const styles = StyleSheet.create({
    button: {
        height: 52,
        borderRadius: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: Spacing.md,
    },
    text: { ...Typography.bodyBold },
    disabled: { opacity: 0.5 },
});
