/**
 * FILE: src/components/ui/Input.tsx
 *
 * DESCRIPTION:
 * A styled text input component.
 *
 * RESPONSIBILITIES:
 * 1. Provides a consistent visual appearance across the app.
 * 2. Highlights with a blue border when focused.
 * 3. Supports left-side SVG icons.
 * 4. Automatically handles password visibility toggling (eye icon).
 */
import React, { useState } from "react";
import {
    View,
    TextInput,
    TextInputProps,
    StyleSheet,
    Pressable,
} from "react-native";
import { Eye, EyeOff } from "lucide-react-native";
import { Colors, Spacing, Typography } from "@/constants/theme";

// Extend standard TextInputProps so this component accepts all normal props
interface InputProps extends TextInputProps {
    icon?: React.ReactNode;
    isPassword?: boolean;
}

export function Input({ icon, isPassword, style, ...props }: InputProps) {
    // ---------------------------------------------------------
    // SECTION 1: State Management
    // ---------------------------------------------------------
    // Tracks if the user is currently typing in this input
    const [isFocused, setIsFocused] = useState(false);

    // Tracks if a password should be shown as plain text
    const [showPassword, setShowPassword] = useState(false);

    // ---------------------------------------------------------
    // SECTION 2: Render Component
    // ---------------------------------------------------------
    return (
        <View style={[styles.container, isFocused && styles.focused, style]}>
            {/* Render the left icon (e.g., Mail, Lock) if provided */}
            {icon && <View style={styles.iconContainer}>{icon}</View>}

            <TextInput
                style={styles.input}
                placeholderTextColor={Colors.textMuted}
                // Update focus state for visual feedback (border color change)
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                // Toggle secure text entry based on state
                secureTextEntry={isPassword && !showPassword}
                {...props}
            />

            {/* Render the eye icon if this is a password field */}
            {isPassword && (
                <Pressable
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeIcon}
                >
                    {showPassword ? (
                        <EyeOff size={20} color={Colors.textMuted} />
                    ) : (
                        <Eye size={20} color={Colors.textMuted} />
                    )}
                </Pressable>
            )}
        </View>
    );
}

// ---------------------------------------------------------
// SECTION 3: Styles
// ---------------------------------------------------------
const styles = StyleSheet.create({
    container: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: Colors.inputBackground,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.inputBackground,
        height: 52,
        paddingHorizontal: Spacing.md,
        marginBottom: Spacing.md,
    },
    // Style applied when the input is active
    focused: {
        borderColor: Colors.primary,
        backgroundColor: Colors.surface,
    },
    iconContainer: { marginRight: Spacing.sm },
    input: { flex: 1, ...Typography.body, height: "100%" },
    eyeIcon: { padding: Spacing.xs },
});
