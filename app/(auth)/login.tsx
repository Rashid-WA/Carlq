import {
    View, StyleSheet, Alert, KeyboardAvoidingView,
    Platform, Dimensions, StatusBar, TouchableOpacity, Text as RNText
} from 'react-native';
import { Text, TextInput } from 'react-native-paper';
import { useState } from 'react';
import { supabase } from '../../src/lib/supabase';
import { router, Link } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, spacing, radius, gradients, shadows } from '../../src/theme';

const { width, height } = Dimensions.get('window');

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);

    async function signIn() {
        if (!email || !password) {
            Alert.alert('Missing Fields', 'Please enter email and password');
            return;
        }
        setLoading(true);
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) Alert.alert('Login Failed', error.message);
        else router.replace('/(app)');
        setLoading(false);
    }

    async function resetPassword() {
        if (!email) {
            Alert.alert('Email Required', 'Enter your email first to receive reset instructions.');
            return;
        }
        const { error } = await supabase.auth.resetPasswordForEmail(email);
        if (error) Alert.alert('Reset Failed', error.message);
        else Alert.alert('Check Your Email', 'Password reset instructions have been sent.');
    }

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={colors.backgroundDark} />

            {/* Deep carbon background with grid */}
            <LinearGradient
                colors={[colors.backgroundDark, colors.background, colors.backgroundLight]}
                style={StyleSheet.absoluteFillObject}
            />

            {/* Horizontal grid lines */}
            {[0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((t, i) => (
                <View key={i} style={[styles.gridLine, { top: height * t }]} />
            ))}

            {/* Vertical grid lines */}
            {[0.2, 0.4, 0.6, 0.8].map((t, i) => (
                <View key={i} style={[styles.gridLineV, { left: width * t }]} />
            ))}

            {/* Cyan glow top-right sphere */}
            <View style={styles.glowOrb1} />
            {/* Amber accent bottom-left */}
            <View style={styles.glowOrb2} />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <View style={styles.content}>
                    {/* ─── Logo / Brand ─────────────────────────────── */}
                    <View style={styles.brand}>
                        <View style={styles.logoRing}>
                            <LinearGradient
                                colors={['#00D4FF', '#0099CC']}
                                style={styles.logoGrad}
                            >
                                <MaterialCommunityIcons name="car-connected" size={30} color="#080C14" />
                            </LinearGradient>
                        </View>
                        <Text style={styles.wordmark}>CARIQ</Text>
                        <View style={styles.taglineRow}>
                            <View style={styles.taglineDash} />
                            <Text style={styles.tagline}>AI DAMAGE INTELLIGENCE</Text>
                            <View style={styles.taglineDash} />
                        </View>
                    </View>

                    {/* ─── Form Panel ────────────────────────────────── */}
                    <View style={styles.panel}>
                        {/* Panel top bar */}
                        <View style={styles.panelBar}>
                            <View style={[styles.panelDot, { backgroundColor: colors.error }]} />
                            <View style={[styles.panelDot, { backgroundColor: colors.warning }]} />
                            <View style={[styles.panelDot, { backgroundColor: colors.success }]} />
                            <Text style={styles.panelTitle}>// AUTH_TERMINAL</Text>
                        </View>

                        <View style={styles.panelBody}>
                            <Text style={styles.label}>OPERATOR ID</Text>
                            <View style={[styles.fieldWrap, focusedField === 'email' && styles.fieldWrapFocused]}>
                                <MaterialCommunityIcons
                                    name="at"
                                    size={16}
                                    color={focusedField === 'email' ? colors.primary : colors.textMuted}
                                    style={styles.fieldIcon}
                                />
                                <TextInput
                                    value={email}
                                    onChangeText={setEmail}
                                    onFocus={() => setFocusedField('email')}
                                    onBlur={() => setFocusedField(null)}
                                    autoCapitalize="none"
                                    keyboardType="email-address"
                                    mode="flat"
                                    placeholder="user@domain.com"
                                    placeholderTextColor={colors.textDisabled}
                                    style={styles.input}
                                    underlineColor="transparent"
                                    activeUnderlineColor="transparent"
                                    textColor={colors.text}
                                />
                            </View>

                            <Text style={[styles.label, { marginTop: spacing.md }]}>ACCESS CODE</Text>
                            <View style={[styles.fieldWrap, focusedField === 'password' && styles.fieldWrapFocused]}>
                                <MaterialCommunityIcons
                                    name="lock-outline"
                                    size={16}
                                    color={focusedField === 'password' ? colors.primary : colors.textMuted}
                                    style={styles.fieldIcon}
                                />
                                <TextInput
                                    value={password}
                                    onChangeText={setPassword}
                                    onFocus={() => setFocusedField('password')}
                                    onBlur={() => setFocusedField(null)}
                                    secureTextEntry={!showPassword}
                                    mode="flat"
                                    placeholder="••••••••"
                                    placeholderTextColor={colors.textDisabled}
                                    style={styles.input}
                                    underlineColor="transparent"
                                    activeUnderlineColor="transparent"
                                    textColor={colors.text}
                                    right={
                                        <TextInput.Icon
                                            icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                                            onPress={() => setShowPassword(!showPassword)}
                                            color={colors.textMuted}
                                            size={18}
                                        />
                                    }
                                />
                            </View>

                            <TouchableOpacity onPress={resetPassword} style={styles.forgotBtn}>
                                <Text style={styles.forgotText}>FORGOT CODE?</Text>
                            </TouchableOpacity>

                            {/* CTA */}
                            <TouchableOpacity
                                onPress={signIn}
                                disabled={loading}
                                activeOpacity={0.85}
                                style={styles.ctaWrap}
                            >
                                <LinearGradient
                                    colors={['#00D4FF', '#0099CC']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={styles.cta}
                                >
                                    {loading ? (
                                        <MaterialCommunityIcons name="loading" size={20} color="#080C14" />
                                    ) : (
                                        <>
                                            <Text style={styles.ctaText}>AUTHENTICATE</Text>
                                            <MaterialCommunityIcons name="arrow-right" size={18} color="#080C14" />
                                        </>
                                    )}
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* ─── Footer ────────────────────────────────────── */}
                    <View style={styles.footer}>
                        <Text style={styles.footerText}>NEW OPERATOR?</Text>
                        <Link href="/(auth)/signup" asChild>
                            <TouchableOpacity>
                                <Text style={styles.footerLink}> CREATE ACCOUNT →</Text>
                            </TouchableOpacity>
                        </Link>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.backgroundDark },
    content: { flex: 1, justifyContent: 'center', paddingHorizontal: spacing.lg },

    // Grid
    gridLine: {
        position: 'absolute', left: 0, right: 0,
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.04)',
    },
    gridLineV: {
        position: 'absolute', top: 0, bottom: 0,
        width: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.04)',
    },

    // Glows
    glowOrb1: {
        position: 'absolute', top: -120, right: -120,
        width: 320, height: 320, borderRadius: 160,
        backgroundColor: 'rgba(0, 212, 255, 0.07)',
    },
    glowOrb2: {
        position: 'absolute', bottom: -80, left: -100,
        width: 260, height: 260, borderRadius: 130,
        backgroundColor: 'rgba(255, 140, 0, 0.07)',
    },

    // Brand
    brand: { alignItems: 'center', marginBottom: spacing.xxl },
    logoRing: {
        width: 70, height: 70, borderRadius: 16,
        borderWidth: 1, borderColor: colors.borderActive,
        alignItems: 'center', justifyContent: 'center',
        marginBottom: spacing.md,
        ...shadows.cyan,
    },
    logoGrad: {
        width: 62, height: 62, borderRadius: 13,
        alignItems: 'center', justifyContent: 'center',
    },
    wordmark: {
        fontSize: 36, fontWeight: '900', color: colors.text,
        letterSpacing: 10, marginBottom: spacing.sm,
    },
    taglineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    taglineDash: { width: 24, height: 1, backgroundColor: colors.textDisabled },
    tagline: { color: colors.textMuted, fontSize: 10, letterSpacing: 3 },

    // Panel — terminal card
    panel: {
        borderWidth: 1, borderColor: colors.border,
        borderRadius: radius.md, overflow: 'hidden',
        backgroundColor: colors.glass,
    },
    panelBar: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        paddingHorizontal: spacing.md, paddingVertical: 10,
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    panelDot: { width: 10, height: 10, borderRadius: 5 },
    panelTitle: {
        color: colors.textMuted, fontSize: 11, letterSpacing: 2,
        fontFamily: undefined, marginLeft: spacing.sm,
    },
    panelBody: { padding: spacing.lg },

    // Field
    label: {
        color: colors.textMuted, fontSize: 10, fontWeight: '700',
        letterSpacing: 2, marginBottom: spacing.xs,
    },
    fieldWrap: {
        flexDirection: 'row', alignItems: 'center',
        borderWidth: 1, borderColor: colors.border,
        borderRadius: radius.sm, backgroundColor: colors.surface,
        paddingLeft: spacing.md,
    },
    fieldWrapFocused: {
        borderColor: colors.borderActive,
        backgroundColor: colors.primaryGlow,
        ...shadows.cyan,
    },
    fieldIcon: { marginRight: spacing.xs },
    input: {
        flex: 1, backgroundColor: 'transparent',
        height: 48, fontSize: 14,
    },

    // Forgot
    forgotBtn: { alignSelf: 'flex-end', marginTop: spacing.xs, marginBottom: spacing.lg },
    forgotText: { color: colors.primary, fontSize: 10, letterSpacing: 2, fontWeight: '700' },

    // CTA
    ctaWrap: { borderRadius: radius.sm, overflow: 'hidden', ...shadows.cyan },
    cta: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: spacing.sm, paddingVertical: 14,
    },
    ctaText: {
        color: '#080C14', fontWeight: '900',
        fontSize: 14, letterSpacing: 3,
    },

    // Footer
    footer: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'center', marginTop: spacing.xl,
    },
    footerText: { color: colors.textMuted, fontSize: 11, letterSpacing: 1 },
    footerLink: { color: colors.primary, fontSize: 11, fontWeight: '700', letterSpacing: 1 },
});
