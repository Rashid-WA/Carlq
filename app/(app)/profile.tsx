import {
    View, StyleSheet, Alert, ScrollView,
    TouchableOpacity, Dimensions, Linking
} from 'react-native';
import { Text } from 'react-native-paper';
import { supabase } from '../../src/lib/supabase';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, spacing, radius, shadows } from '../../src/theme';

const { width } = Dimensions.get('window');

export default function Profile() {
    const [email, setEmail] = useState('');
    const [fullName, setFullName] = useState('');
    const [isAdmin, setIsAdmin] = useState(false);
    const [stats, setStats] = useState({ assessments: 0, vehicles: 0, totalEstimate: 0 });

    useEffect(() => { loadUserData(); }, []);

    async function loadUserData() {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        setEmail(user.email || '');
        setFullName(user.user_metadata?.full_name || '');

        const { data: profile } = await supabase
            .from('user_profiles').select('is_admin, full_name')
            .eq('user_id', user.id).single();
        if (profile) {
            setIsAdmin(profile.is_admin || false);
            if (profile.full_name) setFullName(profile.full_name);
        }

        const { data: assessments, count: ac } = await supabase
            .from('assessments').select('total_estimated_cost', { count: 'exact' })
            .eq('user_id', user.id);
        const { count: vc } = await supabase
            .from('vehicles').select('*', { count: 'exact', head: true })
            .eq('user_id', user.id);

        setStats({
            assessments: ac || 0, vehicles: vc || 0,
            totalEstimate: assessments?.reduce((s, a) => s + (a.total_estimated_cost || 0), 0) || 0,
        });
    }

    async function signOut() {
        Alert.alert('Terminate Session', 'Are you sure?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Sign Out', style: 'destructive',
                onPress: async () => {
                    const { error } = await supabase.auth.signOut();
                    if (error) Alert.alert(error.message);
                    else router.replace('/');
                }
            }
        ]);
    }

    const initials = (fullName || email).slice(0, 2).toUpperCase();
    const displayName = fullName || email.split('@')[0];
    const fmt = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);

    const STATS = [
        { icon: 'clipboard-check-outline', label: 'SCANS', value: String(stats.assessments), color: colors.primary },
        { icon: 'car', label: 'VEHICLES', value: String(stats.vehicles), color: colors.secondary },
        { icon: 'currency-usd', label: 'ESTIMATE', value: fmt(stats.totalEstimate), color: colors.accent },
    ];

    const MENU_GROUPS = [
        ...(isAdmin ? [{
            title: 'ADMIN', items: [
                { icon: 'view-dashboard', label: 'Admin Dashboard', sub: 'Analytics & management', color: '#A855F7', onPress: () => router.push('/(app)/admin') },
            ]
        }] : []),
        {
            title: 'QUICK ACCESS', items: [
                { icon: 'camera-plus', label: 'New Assessment', sub: 'Start a damage scan', color: colors.primary, onPress: () => router.push('/(app)/camera') },
                { icon: 'car', label: 'My Vehicles', sub: 'Manage fleet', color: colors.secondary, onPress: () => router.push('/(app)/vehicles') },
                { icon: 'map-marker-radius', label: 'Repair Shops', sub: 'Find nearby centres', color: colors.accent, onPress: () => router.push('/(app)/repair-centers') },
                { icon: 'engine', label: 'ECU Tuning', sub: 'Performance remaps', color: '#6366F1', onPress: () => router.push('/(app)/ecu-tuning') },
            ]
        },
        {
            title: 'SETTINGS', items: [
                { icon: 'account-cog', label: 'Account', sub: 'Profile & preferences', color: colors.primary, onPress: () => router.push('/(app)/settings') },
                { icon: 'bell-outline', label: 'Notifications', sub: 'Push & email settings', color: colors.textMuted, onPress: () => router.push('/(app)/settings') },
            ]
        },
        {
            title: 'SUPPORT', items: [
                { icon: 'help-circle-outline', label: 'Help & FAQ', sub: null, color: colors.textMuted, onPress: () => Linking.openURL('https://cariq.app/help') },
                { icon: 'email-outline', label: 'Contact Support', sub: 'support@cariq.app', color: colors.textMuted, onPress: () => Linking.openURL('mailto:support@cariq.app') },
                { icon: 'star-outline', label: 'Rate the App', sub: null, color: colors.warning, onPress: () => Linking.openURL('https://cariq.app/rate') },
            ]
        },
    ];

    return (
        <View style={styles.container}>
            {/* Background */}
            <LinearGradient colors={[colors.backgroundDark, colors.background]} style={StyleSheet.absoluteFillObject} />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
                {/* ─── Header ───────────────────────────────────────── */}
                <LinearGradient
                    colors={['rgba(0,212,255,0.12)', 'transparent']}
                    style={styles.headerBg}
                />
                <View style={styles.header}>
                    {/* Avatar */}
                    <View style={styles.avatarRing}>
                        <LinearGradient colors={['#00D4FF', '#0099CC']} style={styles.avatar}>
                            <Text style={styles.avatarText}>{initials}</Text>
                        </LinearGradient>
                        {isAdmin && (
                            <View style={styles.crownBadge}>
                                <MaterialCommunityIcons name="crown" size={10} color="#080C14" />
                            </View>
                        )}
                    </View>
                    <Text style={styles.nameText}>{displayName.toUpperCase()}</Text>
                    <Text style={styles.emailText}>{email}</Text>
                    {isAdmin && (
                        <View style={styles.roleTag}>
                            <MaterialCommunityIcons name="shield-check" size={12} color={colors.primary} />
                            <Text style={styles.roleText}>ADMINISTRATOR</Text>
                        </View>
                    )}
                </View>

                {/* ─── Telemetry Stats ──────────────────────────────── */}
                <View style={styles.statsRow}>
                    {STATS.map(s => (
                        <View key={s.label} style={[styles.statCard, { borderColor: `${s.color}30` }]}>
                            <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
                            <Text style={styles.statLabel}>{s.label}</Text>
                            <View style={[styles.statBar, { backgroundColor: s.color }]} />
                        </View>
                    ))}
                </View>

                {/* ─── Menu Groups ──────────────────────────────────── */}
                <View style={{ paddingHorizontal: spacing.lg }}>
                    {MENU_GROUPS.map(group => (
                        <View key={group.title} style={styles.group}>
                            <Text style={styles.groupTitle}>{group.title}</Text>
                            <View style={styles.menuCard}>
                                {group.items.map((item, idx) => (
                                    <View key={item.label}>
                                        <TouchableOpacity
                                            style={styles.menuRow}
                                            onPress={item.onPress}
                                            activeOpacity={0.7}
                                        >
                                            <View style={[styles.menuIcon, { backgroundColor: `${item.color}15` }]}>
                                                <MaterialCommunityIcons name={item.icon as any} size={18} color={item.color} />
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.menuLabel}>{item.label}</Text>
                                                {item.sub && <Text style={styles.menuSub}>{item.sub}</Text>}
                                            </View>
                                            <MaterialCommunityIcons name="chevron-right" size={16} color={colors.textDisabled} />
                                        </TouchableOpacity>
                                        {idx < group.items.length - 1 && <View style={styles.rowDivider} />}
                                    </View>
                                ))}
                            </View>
                        </View>
                    ))}

                    {/* Sign Out */}
                    <TouchableOpacity style={styles.signoutBtn} onPress={signOut} activeOpacity={0.8}>
                        <MaterialCommunityIcons name="power" size={18} color={colors.error} />
                        <Text style={styles.signoutText}>TERMINATE SESSION</Text>
                    </TouchableOpacity>

                    <Text style={styles.footerText}>CARIQ v1.0.0 · © 2026</Text>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.backgroundDark },
    headerBg: { position: 'absolute', top: 0, left: 0, right: 0, height: 240 },

    header: { alignItems: 'center', paddingTop: 64, paddingBottom: spacing.lg },
    avatarRing: {
        width: 88, height: 88, borderRadius: 20, borderWidth: 1,
        borderColor: colors.borderActive, alignItems: 'center', justifyContent: 'center',
        marginBottom: spacing.md, ...shadows.cyan, position: 'relative',
    },
    avatar: { width: 80, height: 80, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 28, fontWeight: '900', color: '#080C14' },
    crownBadge: {
        position: 'absolute', bottom: -6, right: -6,
        width: 22, height: 22, borderRadius: 6,
        backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
        borderWidth: 2, borderColor: colors.backgroundDark,
    },
    nameText: { fontSize: 18, fontWeight: '900', color: colors.text, letterSpacing: 4, marginBottom: 4 },
    emailText: { color: colors.textMuted, fontSize: 13 },
    roleTag: {
        flexDirection: 'row', alignItems: 'center', gap: 5,
        marginTop: spacing.sm, paddingHorizontal: 12, paddingVertical: 4,
        borderWidth: 1, borderColor: colors.borderActive,
        borderRadius: radius.sm, backgroundColor: colors.primaryGlow,
    },
    roleText: { color: colors.primary, fontSize: 10, fontWeight: '700', letterSpacing: 2 },

    // Telemetry stats
    statsRow: { flexDirection: 'row', paddingHorizontal: spacing.lg, gap: spacing.sm, marginBottom: spacing.xl },
    statCard: {
        flex: 1, paddingVertical: spacing.md, paddingHorizontal: spacing.sm,
        borderWidth: 1, borderRadius: radius.md,
        backgroundColor: colors.surface, alignItems: 'center', overflow: 'hidden',
    },
    statValue: { fontSize: 16, fontWeight: '900', marginBottom: 2 },
    statLabel: { color: colors.textMuted, fontSize: 9, letterSpacing: 2, fontWeight: '600' },
    statBar: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, opacity: 0.5 },

    // Menu
    group: { marginBottom: spacing.lg },
    groupTitle: { color: colors.textMuted, fontSize: 10, letterSpacing: 3, fontWeight: '700', marginBottom: spacing.sm },
    menuCard: {
        borderWidth: 1, borderColor: colors.border,
        borderRadius: radius.md, backgroundColor: colors.glass, overflow: 'hidden',
    },
    menuRow: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.md },
    menuIcon: { width: 36, height: 36, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
    menuLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
    menuSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
    rowDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 68 },

    signoutBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: spacing.sm, borderWidth: 1, borderColor: colors.errorGlow,
        paddingVertical: spacing.md, borderRadius: radius.md,
        backgroundColor: 'rgba(255,61,110,0.07)', marginBottom: spacing.xl,
    },
    signoutText: { color: colors.error, fontWeight: '800', fontSize: 13, letterSpacing: 2 },

    footerText: { textAlign: 'center', color: colors.textDisabled, fontSize: 10, letterSpacing: 2, marginBottom: 20 },
});
