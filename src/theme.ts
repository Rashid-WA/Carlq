import { MD3DarkTheme } from 'react-native-paper';

// ─── PRECISION DARK — Design System ──────────────────────────────────────────
// Aesthetic: High-end car diagnostics cockpit. Electric cyan HUD accents on deep carbon.

export const colors = {
    // Primary — Electric Cyan (HUD/telemetry)
    primary: '#00D4FF',
    primaryDim: '#00A8CC',
    primaryDark: '#007A99',
    primaryGlow: 'rgba(0, 212, 255, 0.2)',

    // Secondary — Neon Amber (energy/performance)
    secondary: '#FF8C00',
    secondaryDim: '#CC7000',
    secondaryGlow: 'rgba(255, 140, 0, 0.2)',

    // Accent — Acid Green (confirmation/success)
    accent: '#00E676',
    accentGlow: 'rgba(0, 230, 118, 0.15)',

    // Carbon Dark Backgrounds
    backgroundDark: '#040710',
    background: '#080C14',
    backgroundLight: '#0D1321',

    // Surface layers (glass panels on carbon)
    surface: 'rgba(255, 255, 255, 0.04)',
    surfaceElevated: 'rgba(255, 255, 255, 0.07)',
    surfaceLight: 'rgba(255, 255, 255, 0.10)',
    surfaceBright: 'rgba(255, 255, 255, 0.14)',

    // Text
    text: '#F0F4FF',
    textSecondary: '#A8B4CC',
    textMuted: '#5C6880',
    textDisabled: '#2E3850',

    // Borders — ultra-thin precision lines
    border: 'rgba(255, 255, 255, 0.08)',
    borderActive: 'rgba(0, 212, 255, 0.4)',
    borderGlow: 'rgba(0, 212, 255, 0.15)',

    // Card special
    card: 'rgba(13, 19, 33, 0.9)',
    cardBorder: 'rgba(255, 255, 255, 0.07)',
    glass: 'rgba(8, 12, 20, 0.85)',
    overlay: 'rgba(0, 0, 0, 0.7)',

    // Status
    success: '#00E676',
    successGlow: 'rgba(0, 230, 118, 0.15)',
    warning: '#FF8C00',
    warningGlow: 'rgba(255, 140, 0, 0.15)',
    error: '#FF3D6E',
    errorGlow: 'rgba(255, 61, 110, 0.15)',
    info: '#00D4FF',

    // Aliases for backward compat (used in old screens)
    accentLight: '#33EDFF',
    primaryLight: '#33DCFF',
    successLight: '#33EB8D',
    warningLight: '#FFAA33',
    errorLight: '#FF6A8F',
    infoLight: '#33DCFF',
};

// Gradients
export const gradients = {
    primary: ['#00D4FF', '#0099CC', '#006999'] as [string, string, string],
    secondary: ['#FF8C00', '#CC6A00', '#994500'] as [string, string, string],
    accent: ['#00E676', '#00B057', '#008040'] as [string, string, string],
    dark: ['#040710', '#080C14', '#0D1321'] as [string, string, string],
    carbon: ['#0D1321', '#080C14', '#040710'] as [string, string, string],
    card: ['rgba(13,19,33,0.95)', 'rgba(8,12,20,0.85)'] as [string, string],
    cyanGlow: ['rgba(0,212,255,0.15)', 'rgba(0,212,255,0.0)'] as [string, string],
    scanLine: ['transparent', 'rgba(0,212,255,0.06)', 'transparent'] as [string, string, string],
};

// Spacing system
export const spacing = {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
};

// Border radius — tighter, more mechanical feel
export const radius = {
    xs: 4,
    sm: 6,
    md: 10,
    lg: 14,
    xl: 20,
    full: 9999,
};

// Shadows with colour-aware glow
export const shadows = {
    sm: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 2,
    },
    md: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
        elevation: 5,
    },
    lg: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
        elevation: 10,
    },
    cyan: {
        shadowColor: '#00D4FF',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 14,
        elevation: 8,
    },
    amber: {
        shadowColor: '#FF8C00',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 6,
    },
    glow: (color: string) => ({
        shadowColor: color,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 16,
        elevation: 8,
    }),
};

// react-native-paper theme
export const theme = {
    ...MD3DarkTheme,
    colors: {
        ...MD3DarkTheme.colors,
        primary: '#00D4FF',
        onPrimary: '#040710',
        primaryContainer: 'rgba(0,212,255,0.15)',
        onPrimaryContainer: '#00D4FF',
        secondary: '#FF8C00',
        onSecondary: '#040710',
        secondaryContainer: 'rgba(255,140,0,0.15)',
        onSecondaryContainer: '#FF8C00',
        tertiary: '#00E676',
        onTertiary: '#040710',
        background: '#080C14',
        onBackground: '#F0F4FF',
        surface: '#0D1321',
        onSurface: '#F0F4FF',
        surfaceVariant: 'rgba(255,255,255,0.10)',
        onSurfaceVariant: '#A8B4CC',
        outline: 'rgba(255,255,255,0.08)',
        outlineVariant: 'rgba(255,255,255,0.07)',
        error: '#FF3D6E',
        onError: '#040710',
        errorContainer: 'rgba(255,61,110,0.15)',
        onErrorContainer: '#FF3D6E',
        inverseSurface: '#F0F4FF',
        inverseOnSurface: '#080C14',
        inversePrimary: '#007A99',
        elevation: {
            level0: 'transparent',
            level1: '#0D1321',
            level2: 'rgba(255,255,255,0.04)',
            level3: 'rgba(255,255,255,0.07)',
            level4: 'rgba(255,255,255,0.10)',
            level5: 'rgba(255,255,255,0.14)',
        },
    },
    roundness: 10,
};

export const navigationTheme = {
    dark: true,
    colors: {
        primary: '#00D4FF',
        background: '#080C14',
        card: '#0D1321',
        text: '#F0F4FF',
        border: 'rgba(255,255,255,0.08)',
        notification: '#FF3D6E',
    },
};
