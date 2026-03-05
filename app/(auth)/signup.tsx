import {
    View, StyleSheet, Alert, KeyboardAvoidingView,
    Platform, ScrollView, StatusBar, TouchableOpacity
} from 'react-native';
import { Text, TextInput, Checkbox } from 'react-native-paper';
import { useState } from 'react';
import { supabase } from '../../src/lib/supabase';
import { router, Link } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, spacing, radius, shadows } from '../../src/theme';

export default function Signup() {
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [agreeTerms, setAgreeTerms] = useState(false);
    const [focused, setFocused] = useState<string | null>(null);

    async function signUp() {
        if (!email || !password || !fullName) {
            Alert.alert('Missing Fields', 'Please fill in all required fields');
            return;
        }
        if (password !== confirmPassword) {
            Alert.alert('Password Mismatch', 'Passwords do not match');
            return;
        }
        if (password.length < 6) {
            Alert.alert('Weak Password', 'Password must be at least 6 characters');
            return;
        }
        if (!agreeTerms) {
            Alert.alert('Terms Required', 'Please agree to the terms and conditions');
            return;
        }
        setLoading(true);
        const { error } = await supabase.auth.signUp({
            email, password,
            options: { data: { full_name: fullName } }
        });
        if (error) Alert.alert('Signup Failed', error.message);
        else {
            Alert.alert('Access Granted', 'Account created! Check your email to verify.');
            router.replace('/(app)');
        }
        setLoading(false);
    }

    const field = (key: string, label: string, icon: string, props: any) => (
        <View style={{ marginBottom: spacing.md }}>
            <Text style={styles.label}>{label}</Text>
            <View style={[styles.fieldWrap, focused === key && styles.fieldFocused]}>
                <MaterialCommunityIcons
                    name={icon as any}
                    size={16}
                    color={focused === key ? colors.primary : colors.textMuted}
                    style={{ marginRight: spacing.xs }}
                />
                <TextInput
                    {...props}
                    onFocus={() => setFocused(key)}
                    onBlur={() => setFocused(null)}
                    mode="flat"
                    placeholderTextColor={colors.textDisabled}
                    style={styles.input}
                    underlineColor="transparent"
                    activeUnderlineColor="transparent"
                    textColor={colors.text}
                />
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={colors.backgroundDark} />
            <LinearGradient
                colors={[colors.backgroundDark, colors.background, colors.backgroundLight]}
                style={StyleSheet.absoluteFillObject}
            />

            {/* Grid overlay */}
            {[0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((t, i) => (
                <View key={i} style={[styles.gridLine, { top: `${t * 100}%` as any }]} />
            ))}

            {/* Glow orbs */}
            <View style={styles.orb1} />
            <View style={styles.orb2} />

            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scroll}
                >
                    {/* Brand */}
                    <View style={styles.brand}>
                        <View style={styles.logoRing}>
                            <LinearGradient colors={['#00E676', '#00B057']} style={styles.logoGrad}>
                                <MaterialCommunityIcons name="account-plus" size={28} color="#080C14" />
                            </LinearGradient>
                        </View>
                        <Text style={styles.wordmark}>CARIQ</Text>
                        <Text style={styles.tagline}>REGISTER NEW OPERATOR</Text>
                    </View>

                    {/* Panel */}
                    <View style={styles.panel}>
                        <View style={styles.panelBar}>
                            <View style={[styles.dot, { backgroundColor: colors.error }]} />
                            <View style={[styles.dot, { backgroundColor: colors.warning }]} />
                            <View style={[styles.dot, { backgroundColor: colors.success }]} />
                            <Text style={styles.panelTitle}>// NEW_ACCOUNT</Text>
                        </View>
                        <View style={styles.panelBody}>
                            {field('name', 'FULL NAME', 'account-outline', {
                                value: fullName, onChangeText: setFullName,
                                placeholder: 'John Driver',
                            })}
                            {field('email', 'OPERATOR EMAIL', 'at', {
                                value: email, onChangeText: setEmail,
                                autoCapitalize: 'none', keyboardType: 'email-address',
                                placeholder: 'user@domain.com',
                            })}
                            {field('pass', 'ACCESS CODE', 'lock-outline', {
                                value: password, onChangeText: setPassword,
                                secureTextEntry: !showPassword, placeholder: '••••••••',
                                right: <TextInput.Icon
                                    icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                                    onPress={() => setShowPassword(!showPassword)}
                                    color={colors.textMuted} size={16}
                                />,
                            })}
                            {field('confirm', 'CONFIRM CODE', 'lock-check-outline', {
                                value: confirmPassword, onChangeText: setConfirmPassword,
                                secureTextEntry: !showPassword, placeholder: '••••••••',
                            })}

                            {/* Terms */}
                            <TouchableOpacity
                                onPress={() => setAgreeTerms(!agreeTerms)}
                                style={styles.termsRow}
                            >
                                <View style={[styles.checkbox, agreeTerms && styles.checkboxOn]}>
                                    {agreeTerms && (
                                        <MaterialCommunityIcons name="check" size={12} color="#080C14" />
                                    )}
                                </View>
                                <Text style={styles.termsText}>
                                    I agree to the{' '}
                                    <Text style={{ color: colors.primary }}>Terms</Text>
                                    {' & '}
                                    <Text style={{ color: colors.primary }}>Privacy Policy</Text>
                                </Text>
                            </TouchableOpacity>

                            {/* CTA */}
                            <TouchableOpacity
                                onPress={signUp}
                                disabled={loading}
                                activeOpacity={0.85}
                                style={styles.ctaWrap}
                            >
                                <LinearGradient
                                    colors={['#00E676', '#00B057']}
                                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                                    style={styles.cta}
                                >
                                    <Text style={styles.ctaText}>
                                        {loading ? 'INITIATING...' : 'CREATE ACCOUNT →'}
                                    </Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Footer */}
                    <View style={styles.footer}>
                        <Text style={styles.footerText}>ALREADY REGISTERED?</Text>
                        <Link href="/(auth)/login" asChild>
                            <TouchableOpacity>
                                <Text style={styles.footerLink}> SIGN IN →</Text>
                            </TouchableOpacity>
                        </Link>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.backgroundDark },
    scroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg, paddingVertical: 60 },
    gridLine: {
        position: 'absolute', left: 0, right: 0,
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.04)',
    },
    orb1: {
        position: 'absolute', top: -80, left: -80,
        width: 240, height: 240, borderRadius: 120,
        backgroundColor: 'rgba(0,230,118,0.06)',
    },
    orb2: {
        position: 'absolute', bottom: -60, right: -60,
        width: 200, height: 200, borderRadius: 100,
        backgroundColor: 'rgba(0,212,255,0.06)',
    },
    brand: { alignItems: 'center', marginBottom: spacing.xl },
    logoRing: {
        width: 64, height: 64, borderRadius: 14,
        borderWidth: 1, borderColor: 'rgba(0,230,118,0.4)',
        alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md,
        shadowColor: '#00E676', shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5, shadowRadius: 14, elevation: 8,
    },
    logoGrad: { width: 56, height: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    wordmark: { fontSize: 30, fontWeight: '900', color: colors.text, letterSpacing: 8, marginBottom: 6 },
    tagline: { color: colors.textMuted, fontSize: 10, letterSpacing: 3, fontWeight: '600' },
    panel: {
        borderWidth: 1, borderColor: colors.border,
        borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.glass,
    },
    panelBar: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        paddingHorizontal: spacing.md, paddingVertical: 10,
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    dot: { width: 10, height: 10, borderRadius: 5 },
    panelTitle: { color: colors.textMuted, fontSize: 11, letterSpacing: 2, marginLeft: spacing.sm },
    panelBody: { padding: spacing.lg },
    label: { color: colors.textMuted, fontSize: 10, fontWeight: '700', letterSpacing: 2, marginBottom: 6 },
    fieldWrap: {
        flexDirection: 'row', alignItems: 'center',
        borderWidth: 1, borderColor: colors.border,
        borderRadius: radius.sm, backgroundColor: colors.surface, paddingLeft: spacing.md,
    },
    fieldFocused: {
        borderColor: colors.borderActive, backgroundColor: colors.primaryGlow, ...shadows.cyan
    },
    input: { flex: 1, backgroundColor: 'transparent', height: 46, fontSize: 14 },
    termsRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.lg },
    checkbox: {
        width: 18, height: 18, borderRadius: 4,
        borderWidth: 1, borderColor: colors.border,
        backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center',
    },
    checkboxOn: { backgroundColor: colors.success, borderColor: colors.success },
    termsText: { flex: 1, color: colors.textMuted, fontSize: 12 },
    ctaWrap: { borderRadius: radius.sm, overflow: 'hidden', ...shadows.glow('#00E676') },
    cta: { paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
    ctaText: { color: '#080C14', fontWeight: '900', fontSize: 14, letterSpacing: 3 },
    footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: spacing.xl },
    footerText: { color: colors.textMuted, fontSize: 11, letterSpacing: 1 },
    footerLink: { color: colors.primary, fontSize: 11, fontWeight: '700', letterSpacing: 1 },
});
