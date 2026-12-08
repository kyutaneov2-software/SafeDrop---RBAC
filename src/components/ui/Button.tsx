/**
 * src/components/ui/Button.tsx
 *
 * A highly reusable, cross-platform button component.
 * Supports multiple variants (primary, outline, ghost) and loading states.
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
    const isDisabled = disabled || loading;

    const getVariantStyle = (): ViewStyle => {
        if (variant === "outline")
            return {
                backgroundColor: "transparent",
                borderWidth: 1,
                borderColor: Colors.border,
            };
        if (variant === "ghost") return { backgroundColor: "transparent" };
        if (variant === "danger") return { backgroundColor: Colors.danger };
        return { backgroundColor: Colors.primary };
    };

    const getTextStyle = (): TextStyle => {
        if (variant === "outline" || variant === "ghost")
            return { color: Colors.text };
        return { color: Colors.surface };
    };

    return (
        <Pressable
            onPress={onPress}
            disabled={isDisabled}
            style={({ pressed }) => [
                styles.button,
                getVariantStyle(),
                isDisabled && styles.disabled,
                pressed && !isDisabled && { opacity: 0.8 },
                style,
            ]}
        >
            {loading ? (
                <ActivityIndicator color={getTextStyle().color} />
            ) : (
                <>
                    {icon}
                    <Text
                        style={[
                            styles.text,
                            getTextStyle(),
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
