import { View, StyleSheet, StatusBar, TouchableOpacity, Dimensions } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { supabase } from '../src/lib/supabase';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, shadows } from '../src/theme';

const { width, height } = Dimensions.get('window');

export default function Index() {
    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) router.replace('/(app)');
        });
    }, []);

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={colors.backgroundDark} />

            {/* Carbon gradient bg */}
            <LinearGradient
                colors={[colors.backgroundDark, colors.background, colors.backgroundLight]}
                style={StyleSheet.absoluteFillObject}
            />

            {/* Grid lines */}
            {[0.12, 0.24, 0.36, 0.48, 0.60, 0.72, 0.84, 0.96].map((t, i) => (
                <View key={i} style={[styles.gl, { top: height * t }]} />
            ))}
            {[0.15, 0.3, 0.5, 0.65, 0.8].map((t, i) => (
                <View key={'v' + i} style={[styles.glV, { left: width * t }]} />
            ))}

            {/* Glow orbs */}
            <View style={styles.orb1} />
            <View style={styles.orb2} />

            {/* Brand section */}
            <View style={styles.brandSection}>
                {/* Logo */}
                <View style={styles.logoOuter}>
                    <LinearGradient
                        colors={['#00D4FF', '#0099CC']}
                        style={styles.logoInner}
                    >
                        <MaterialCommunityIcons name="car-connected" size={44} color="#080C14" />
                    </LinearGradient>
                </View>

                {/* Word mark */}
                <Text style={styles.wordmark}>CARIQ</Text>

                {/* Thin divider with label */}
                <View style={styles.dividerRow}>
                    <View style={styles.divLine} />
                    <Text style={styles.divLabel}>AI DAMAGE INTELLIGENCE</Text>
                    <View style={styles.divLine} />
                </View>

                {/* Feature tags */}
                <View style={styles.tags}>
                    {['SCAN', 'ANALYSE', 'ESTIMATE'].map((tag, i) => (
                        <View key={tag} style={styles.tag}>
                            {i > 0 && <View style={styles.tagDot} />}
                            <Text style={styles.tagText}>{tag}</Text>
                        </View>
                    ))}
                </View>
            </View>

            {/* CTA Buttons */}
            <View style={styles.actions}>
                {/* LOGIN */}
                <TouchableOpacity
                    onPress={() => router.push('/(auth)/login')}
                    activeOpacity={0.85}
                    style={styles.ctaWrap}
                >
                    <LinearGradient
                        colors={['#00D4FF', '#0099CC']}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                        style={styles.cta}
                    >
                        <Text style={styles.ctaText}>AUTHENTICATE</Text>
                        <MaterialCommunityIcons name="arrow-right" size={18} color="#080C14" />
                    </LinearGradient>
                </TouchableOpacity>

                {/* SIGNUP */}
                <TouchableOpacity
                    onPress={() => router.push('/(auth)/signup')}
                    activeOpacity={0.85}
                    style={styles.ctaOutlineWrap}
                >
                    <Text style={styles.ctaOutlineText}>CREATE OPERATOR ACCOUNT</Text>
                </TouchableOpacity>
            </View>

            {/* Footer */}
            <Text style={styles.footer}>POWERED BY AI · v1.0.0</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.backgroundDark },

    gl: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.035)' },
    glV: { position: 'absolute', top: 0, bottom: 0, width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.035)' },

    orb1: { position: 'absolute', top: -100, right: -80, width: 280, height: 280, borderRadius: 140, backgroundColor: 'rgba(0,212,255,0.08)' },
    orb2: { position: 'absolute', bottom: -60, left: -80, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,140,0,0.07)' },

    brandSection: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    logoOuter: {
        width: 100, height: 100, borderRadius: 22,
        borderWidth: 1, borderColor: colors.borderActive,
        alignItems: 'center', justifyContent: 'center',
        marginBottom: 28,
        ...shadows.cyan,
    },
    logoInner: { width: 90, height: 90, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },

    wordmark: {
        fontSize: 48, fontWeight: '900', color: colors.text,
        letterSpacing: 16, marginBottom: 16,
    },

    dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 28 },
    divLine: { flex: 1, maxWidth: 40, height: StyleSheet.hairlineWidth, backgroundColor: colors.textDisabled },
    divLabel: { color: colors.textMuted, fontSize: 10, letterSpacing: 4, fontWeight: '600' },

    tags: { flexDirection: 'row', alignItems: 'center', gap: 0 },
    tag: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    tagDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.primary, marginHorizontal: 10 },
    tagText: { color: colors.primary, fontSize: 11, fontWeight: '700', letterSpacing: 3 },

    actions: { paddingHorizontal: 32, paddingBottom: 20, gap: 14 },
    ctaWrap: { borderRadius: 8, overflow: 'hidden', ...shadows.cyan },
    cta: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 10, paddingVertical: 16,
    },
    ctaText: { color: '#080C14', fontWeight: '900', fontSize: 15, letterSpacing: 3 },

    ctaOutlineWrap: {
        borderWidth: 1, borderColor: colors.border,
        borderRadius: 8, paddingVertical: 15,
        alignItems: 'center',
    },
    ctaOutlineText: { color: colors.textSecondary, fontWeight: '700', fontSize: 13, letterSpacing: 2 },

    footer: {
        textAlign: 'center', paddingBottom: 32,
        color: colors.textDisabled, fontSize: 10, letterSpacing: 3,
    },
});
