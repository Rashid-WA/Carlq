import {
    View, StyleSheet, ScrollView, TouchableOpacity,
    StatusBar, Alert, Switch
} from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { colors, spacing, radius, shadows } from '../../src/theme';
import { supabase } from '../../src/lib/supabase';
import { router } from 'expo-router';

export default function Settings() {
    const [pushNotifs, setPushNotifs] = useState(true);
    const [emailReports, setEmailReports] = useState(false);
    const [locationServices, setLocationServices] = useState(true);
    const [biometricAuth, setBiometricAuth] = useState(false);
    const [highQualityImages, setHighQualityImages] = useState(true);

    const SECTIONS = [
        {
            title: 'NOTIFICATIONS', icon: 'bell-outline', items: [
                {
                    label: 'Push Notifications', sub: 'Assessment updates & alerts',
                    toggle: pushNotifs, onToggle: setPushNotifs
                },
                {
                    label: 'Email Reports', sub: 'Damage report summaries',
                    toggle: emailReports, onToggle: setEmailReports
                },
            ]
        },
        {
            title: 'PRIVACY & SECURITY', icon: 'shield-outline', items: [
                {
                    label: 'Location Services', sub: 'For nearby repair shops',
                    toggle: locationServices, onToggle: setLocationServices
                },
                {
                    label: 'Biometric Auth', sub: 'Face ID / Fingerprint login',
                    toggle: biometricAuth, onToggle: setBiometricAuth
                },
            ]
        },
        {
            title: 'PERFORMANCE', icon: 'tune', items: [
                {
                    label: 'High Quality Images', sub: 'Better accuracy, higher storage',
                    toggle: highQualityImages, onToggle: setHighQualityImages
                },
            ]
        },
    ];

    const NAV_ITEMS = [
        { label: 'Account Details', icon: 'account-circle-outline', color: colors.primary, onPress: () => { } },
        { label: 'Change Password', icon: 'lock-reset', color: colors.warning, onPress: () => { } },
        { label: 'Pricing Region', icon: 'earth', color: colors.success, onPress: () => { } },
        { label: 'Vehicle Defaults', icon: 'car-cog', color: '#A855F7', onPress: () => { } },
        { label: 'Privacy Policy', icon: 'file-document-outline', color: colors.textMuted, onPress: () => { } },
        { label: 'Terms of Service', icon: 'handshake-outline', color: colors.textMuted, onPress: () => { } },
    ];

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={colors.backgroundDark} />
            <LinearGradient colors={[colors.backgroundDark, colors.background]} style={StyleSheet.absoluteFillObject} />

            {/* Glow orb */}
            <View style={styles.orb} />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerSub}>SYSTEM</Text>
                    <Text style={styles.headerTitle}>SETTINGS</Text>
                </View>

                <View style={{ paddingHorizontal: spacing.lg }}>
                    {/* Toggle sections */}
                    {SECTIONS.map(sec => (
                        <View key={sec.title} style={styles.section}>
                            <View style={styles.secHead}>
                                <MaterialCommunityIcons name={sec.icon as any} size={14} color={colors.primary} />
                                <Text style={styles.secTitle}>{sec.title}</Text>
                            </View>
                            <View style={styles.card}>
                                {sec.items.map((item, idx) => (
                                    <View key={item.label}>
                                        <View style={styles.toggleRow}>
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.toggleLabel}>{item.label}</Text>
                                                <Text style={styles.toggleSub}>{item.sub}</Text>
                                            </View>
                                            <Switch
                                                value={item.toggle}
                                                onValueChange={item.onToggle}
                                                trackColor={{ false: colors.border, true: colors.primaryGlow }}
                                                thumbColor={item.toggle ? colors.primary : colors.textMuted}
                                                ios_backgroundColor={colors.border}
                                            />
                                        </View>
                                        {idx < sec.items.length - 1 && <View style={styles.divider} />}
                                    </View>
                                ))}
                            </View>
                        </View>
                    ))}

                    {/* Nav items */}
                    <View style={styles.section}>
                        <View style={styles.secHead}>
                            <MaterialCommunityIcons name="cog-outline" size={14} color={colors.primary} />
                            <Text style={styles.secTitle}>ACCOUNT & LEGAL</Text>
                        </View>
                        <View style={styles.card}>
                            {NAV_ITEMS.map((item, idx) => (
                                <View key={item.label}>
                                    <TouchableOpacity style={styles.navRow} onPress={item.onPress} activeOpacity={0.7}>
                                        <View style={[styles.navIconBg, { backgroundColor: `${item.color}15` }]}>
                                            <MaterialCommunityIcons name={item.icon as any} size={16} color={item.color} />
                                        </View>
                                        <Text style={styles.navLabel}>{item.label}</Text>
                                        <MaterialCommunityIcons name="chevron-right" size={16} color={colors.textDisabled} />
                                    </TouchableOpacity>
                                    {idx < NAV_ITEMS.length - 1 && <View style={styles.divider} />}
                                </View>
                            ))}
                        </View>
                    </View>

                    {/* App info */}
                    <View style={styles.appInfo}>
                        <View style={styles.appInfoRow}>
                            <View style={styles.versionDot} />
                            <Text style={styles.appInfoText}>CARIQ v1.0.0 · BUILD 2026</Text>
                            <View style={styles.versionDot} />
                        </View>
                        <Text style={styles.appInfoSub}>AI damage intelligence · All rights reserved</Text>
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.backgroundDark },
    orb: {
        position: 'absolute', top: -80, right: -80,
        width: 240, height: 240, borderRadius: 120,
        backgroundColor: 'rgba(0,212,255,0.06)',
    },

    header: { paddingHorizontal: spacing.lg, paddingTop: 64, paddingBottom: spacing.xl },
    headerSub: { color: colors.textMuted, fontSize: 10, letterSpacing: 3, fontWeight: '600', marginBottom: 4 },
    headerTitle: { color: colors.text, fontSize: 28, fontWeight: '900', letterSpacing: 6 },

    section: { marginBottom: spacing.lg },
    secHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.sm },
    secTitle: { color: colors.textMuted, fontSize: 10, fontWeight: '700', letterSpacing: 3 },

    card: {
        borderWidth: 1, borderColor: colors.border,
        borderRadius: radius.md, backgroundColor: colors.glass, overflow: 'hidden',
    },
    toggleRow: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.md,
        padding: spacing.md,
    },
    toggleLabel: { color: colors.text, fontWeight: '600', fontSize: 14, marginBottom: 2 },
    toggleSub: { color: colors.textMuted, fontSize: 12 },
    divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },

    navRow: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.md },
    navIconBg: { width: 34, height: 34, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
    navLabel: { flex: 1, color: colors.text, fontWeight: '500', fontSize: 14 },

    appInfo: { alignItems: 'center', paddingVertical: spacing.xl, marginBottom: spacing.md },
    appInfoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 6 },
    versionDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.primary },
    appInfoText: { color: colors.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 2 },
    appInfoSub: { color: colors.textDisabled, fontSize: 10, letterSpacing: 1 },
});
