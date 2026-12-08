/**
 * src/components/ui/Input.tsx
 *
 * A styled text input with support for left-side SVG icons,
 * secure text entry toggles, and focus states.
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

interface InputProps extends TextInputProps {
    icon?: React.ReactNode;
    isPassword?: boolean;
}

export function Input({ icon, isPassword, style, ...props }: InputProps) {
    const [isFocused, setIsFocused] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    return (
        <View style={[styles.container, isFocused && styles.focused, style]}>
            {icon && <View style={styles.iconContainer}>{icon}</View>}
            <TextInput
                style={styles.input}
                placeholderTextColor={Colors.textMuted}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                secureTextEntry={isPassword && !showPassword}
                {...props}
            />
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
    focused: {
        borderColor: Colors.primary,
        backgroundColor: Colors.surface,
    },
    iconContainer: { marginRight: Spacing.sm },
    input: { flex: 1, ...Typography.body, height: "100%" },
    eyeIcon: { padding: Spacing.xs },
});
