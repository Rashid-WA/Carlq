import React from 'react';
import { View, StyleSheet, ViewStyle, Pressable, Animated } from 'react-native';
import { Text, Surface, useTheme, ActivityIndicator } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, spacing, radius, shadows, gradients } from '../../theme';

// Default gradient colors tuple
const defaultGradientColors: readonly [string, string] = ['rgba(30, 41, 59, 0.9)', 'rgba(30, 41, 59, 0.7)'];

// ============================================
// Gradient Card Component
// ============================================
interface GradientCardProps {
    children: React.ReactNode;
    style?: ViewStyle;
    gradientColors?: readonly [string, string, ...string[]];
    onPress?: () => void;
}

export function GradientCard({ children, style, gradientColors, onPress }: GradientCardProps) {
    const content = (
        <LinearGradient
            colors={gradientColors || defaultGradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.gradientCard, style]}
        >
            {children}
        </LinearGradient>
    );

    if (onPress) {
        return (
            <Pressable onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.9 : 1 }]}>
                {content}
            </Pressable>
        );
    }
    return content;
}

// ============================================
// Glass Card Component
// ============================================
interface GlassCardProps {
    children: React.ReactNode;
    style?: ViewStyle;
    blur?: boolean;
}

export function GlassCard({ children, style }: GlassCardProps) {
    return (
        <View style={[styles.glassCard, style]}>
            {children}
        </View>
    );
}

// ============================================
// Stat Card Component
// ============================================
interface StatCardProps {
    icon: string;
    label: string;
    value: string | number;
    color?: string;
    trend?: { value: number; positive: boolean };
    style?: ViewStyle;
}

export function StatCard({ icon, label, value, color, trend, style }: StatCardProps) {
    const theme = useTheme();
    const iconColor = color || theme.colors.primary;

    return (
        <GradientCard style={StyleSheet.flatten([styles.statCard, style])}>
            <View style={[styles.statIconContainer, { backgroundColor: `${iconColor}20` }]}>
                <MaterialCommunityIcons name={icon as any} size={24} color={iconColor} />
            </View>
            <Text variant="bodySmall" style={styles.statLabel}>{label}</Text>
            <Text variant="headlineSmall" style={styles.statValue}>{value}</Text>
            {trend && (
                <View style={styles.trendContainer}>
                    <MaterialCommunityIcons
                        name={trend.positive ? 'trending-up' : 'trending-down'}
                        size={14}
                        color={trend.positive ? colors.success : colors.error}
                    />
                    <Text style={[styles.trendText, { color: trend.positive ? colors.success : colors.error }]}>
                        {trend.value}%
                    </Text>
                </View>
            )}
        </GradientCard>
    );
}

// ============================================
// Section Header Component
// ============================================
interface SectionHeaderProps {
    title: string;
    subtitle?: string;
    action?: { label: string; onPress: () => void };
}

export function SectionHeader({ title, subtitle, action }: SectionHeaderProps) {
    const theme = useTheme();

    return (
        <View style={styles.sectionHeader}>
            <View>
                <Text variant="titleMedium" style={styles.sectionTitle}>{title}</Text>
                {subtitle && (
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        {subtitle}
                    </Text>
                )}
            </View>
            {action && (
                <Pressable onPress={action.onPress}>
                    <Text style={{ color: theme.colors.primary, fontWeight: '600' }}>
                        {action.label}
                    </Text>
                </Pressable>
            )}
        </View>
    );
}

// ============================================
// Icon Badge Component
// ============================================
interface IconBadgeProps {
    icon: string;
    color: string;
    size?: 'sm' | 'md' | 'lg';
}

export function IconBadge({ icon, color, size = 'md' }: IconBadgeProps) {
    const sizes = { sm: 32, md: 48, lg: 64 };
    const iconSizes = { sm: 16, md: 24, lg: 32 };
    const containerSize = sizes[size];
    const iconSize = iconSizes[size];

    return (
        <View style={[
            styles.iconBadge,
            { width: containerSize, height: containerSize, backgroundColor: `${color}20` }
        ]}>
            <MaterialCommunityIcons name={icon as any} size={iconSize} color={color} />
        </View>
    );
}

// ============================================
// Premium Button Component
// ============================================
interface PremiumButtonProps {
    onPress: () => void;
    title: string;
    icon?: string;
    loading?: boolean;
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
    size?: 'sm' | 'md' | 'lg';
    fullWidth?: boolean;
    disabled?: boolean;
}

export function PremiumButton({
    onPress,
    title,
    icon,
    loading,
    variant = 'primary',
    size = 'md',
    fullWidth,
    disabled
}: PremiumButtonProps) {
    const theme = useTheme();

    const heights = { sm: 36, md: 48, lg: 56 };
    const paddingH = { sm: 16, md: 24, lg: 32 };
    const fontSizes = { sm: 14, md: 16, lg: 18 };
    const iconSizes = { sm: 16, md: 20, lg: 24 };

    const getColors = () => {
        switch (variant) {
            case 'primary':
                return { bg: gradients.primary, text: '#FFF' };
            case 'secondary':
                return { bg: gradients.secondary, text: '#FFF' };
            case 'outline':
                return { bg: ['transparent', 'transparent'], text: theme.colors.primary };
            case 'ghost':
                return { bg: ['transparent', 'transparent'], text: theme.colors.onSurfaceVariant };
        }
    };

    const { bg, text } = getColors();

    return (
        <Pressable
            onPress={onPress}
            disabled={disabled || loading}
            style={({ pressed }) => [
                { opacity: (pressed || disabled) ? 0.7 : 1, width: fullWidth ? '100%' : 'auto' }
            ]}
        >
            <LinearGradient
                colors={bg as any}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[
                    styles.premiumButton,
                    {
                        height: heights[size],
                        paddingHorizontal: paddingH[size],
                        borderWidth: variant === 'outline' ? 1.5 : 0,
                        borderColor: theme.colors.primary,
                    }
                ]}
            >
                {loading ? (
                    <ActivityIndicator size="small" color={text} />
                ) : (
                    <>
                        {icon && (
                            <MaterialCommunityIcons
                                name={icon as any}
                                size={iconSizes[size]}
                                color={text}
                                style={{ marginRight: 8 }}
                            />
                        )}
                        <Text style={{ color: text, fontSize: fontSizes[size], fontWeight: '600' }}>
                            {title}
                        </Text>
                    </>
                )}
            </LinearGradient>
        </Pressable>
    );
}

// ============================================
// Empty State Component
// ============================================
interface EmptyStateProps {
    icon: string;
    title: string;
    description: string;
    action?: { label: string; onPress: () => void };
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
    const theme = useTheme();

    return (
        <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
                <MaterialCommunityIcons name={icon as any} size={48} color={theme.colors.outline} />
            </View>
            <Text variant="titleMedium" style={styles.emptyTitle}>{title}</Text>
            <Text variant="bodyMedium" style={styles.emptyDescription}>{description}</Text>
            {action && (
                <PremiumButton
                    onPress={action.onPress}
                    title={action.label}
                    variant="primary"
                    size="md"
                    icon="plus"
                />
            )}
        </View>
    );
}

// ============================================
// Divider with Label
// ============================================
interface LabeledDividerProps {
    label: string;
}

export function LabeledDivider({ label }: LabeledDividerProps) {
    const theme = useTheme();

    return (
        <View style={styles.labeledDivider}>
            <View style={[styles.dividerLine, { backgroundColor: theme.colors.outlineVariant }]} />
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant, marginHorizontal: 16 }}>
                {label}
            </Text>
            <View style={[styles.dividerLine, { backgroundColor: theme.colors.outlineVariant }]} />
        </View>
    );
}

// ============================================
// Page Header Component
// ============================================
interface PageHeaderProps {
    title: string;
    subtitle?: string;
    gradientColors?: [string, string, ...string[]];
}

export function PageHeader({ title, subtitle, gradientColors }: PageHeaderProps) {
    return (
        <LinearGradient
            colors={gradientColors || gradients.primary}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.pageHeader}
        >
            <Text variant="headlineMedium" style={styles.pageHeaderTitle}>{title}</Text>
            {subtitle && (
                <Text variant="bodyMedium" style={styles.pageHeaderSubtitle}>{subtitle}</Text>
            )}
        </LinearGradient>
    );
}

// ============================================
// Styles
// ============================================
const styles = StyleSheet.create({
    gradientCard: {
        borderRadius: radius.lg,
        padding: spacing.md,
        borderWidth: 1,
        borderColor: colors.cardBorder,
    },
    glassCard: {
        backgroundColor: colors.glass,
        borderRadius: radius.lg,
        padding: spacing.md,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        ...shadows.md,
    },
    statCard: {
        padding: spacing.md,
        minWidth: 140,
    },
    statIconContainer: {
        width: 44,
        height: 44,
        borderRadius: radius.md,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    statLabel: {
        color: colors.textMuted,
        marginBottom: 4,
    },
    statValue: {
        fontWeight: 'bold',
        color: colors.text,
    },
    trendContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    trendText: {
        fontSize: 12,
        marginLeft: 4,
        fontWeight: '600',
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.md,
        paddingHorizontal: spacing.md,
    },
    sectionTitle: {
        fontWeight: 'bold',
        color: colors.text,
    },
    iconBadge: {
        borderRadius: radius.md,
        justifyContent: 'center',
        alignItems: 'center',
    },
    premiumButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.md,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.xl,
    },
    emptyIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: colors.surfaceLight,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    emptyTitle: {
        fontWeight: '600',
        color: colors.textSecondary,
        marginBottom: spacing.xs,
    },
    emptyDescription: {
        color: colors.textMuted,
        textAlign: 'center',
        marginBottom: spacing.lg,
    },
    labeledDivider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: spacing.lg,
    },
    dividerLine: {
        flex: 1,
        height: 1,
    },
    pageHeader: {
        paddingTop: 60,
        paddingBottom: 30,
        paddingHorizontal: spacing.lg,
        borderBottomLeftRadius: radius.xl,
        borderBottomRightRadius: radius.xl,
    },
    pageHeaderTitle: {
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    pageHeaderSubtitle: {
        color: 'rgba(255,255,255,0.8)',
        marginTop: 4,
    },
});
