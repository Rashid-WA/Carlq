import {
    View, StyleSheet, ScrollView, TouchableOpacity,
    Dimensions, StatusBar, ActivityIndicator
} from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import { useEffect, useState, useCallback } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../../src/lib/supabase';
import { colors, spacing, radius, shadows, gradients } from '../../src/theme';
import { Assessment } from '../../src/types';

const { width } = Dimensions.get('window');

export default function Dashboard() {
    const [userName, setUserName] = useState('');
    const [assessments, setAssessments] = useState<Assessment[]>([]);
    const [stats, setStats] = useState({ total: 0, completed: 0, totalCost: 0, monthCount: 0 });
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        setLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { setLoading(false); return; }

        // Name
        const { data: profile } = await supabase.from('user_profiles')
            .select('full_name').eq('user_id', user.id).single();
        setUserName(profile?.full_name || user.email?.split('@')[0] || 'Operator');

        // Assessments
        const { data: all } = await supabase.from('assessments')
            .select('*, vehicles(*), damage_items(*)')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(20);

        const list = (all || []) as Assessment[];
        setAssessments(list);

        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
        setStats({
            total: list.length,
            completed: list.filter(a => a.status === 'completed').length,
            totalCost: list.reduce((s, a) => s + (a.total_estimated_cost || 0), 0),
            monthCount: list.filter(a => a.created_at >= monthStart).length,
        });
        setLoading(false);
    }, []);

    useEffect(() => { load(); }, [load]);

    const fmt = (n: number) => {
        if (n >= 100000) return `₹${(n / 100000).toFixed(2)}L`; // Lakhs for India
        if (n >= 1000) return `₹${(n / 1000).toFixed(1)}k`;
        return `₹${n.toFixed(0)}`;
    };
    const statusColor = (s: string) =>
        s === 'completed' ? colors.success :
            s === 'processing' ? colors.primary :
                s === 'failed' ? colors.error : colors.textMuted;

    const STATS = [
        { label: 'TOTAL SCANS', value: String(stats.total), icon: 'radar', color: colors.primary },
        { label: 'COMPLETED', value: String(stats.completed), icon: 'check-decagram', color: colors.success },
        { label: 'COST EST.', value: fmt(stats.totalCost), icon: 'currency-usd', color: colors.warning },
        { label: 'THIS MONTH', value: String(stats.monthCount), icon: 'calendar-month', color: '#A855F7' },
    ];

    const ACTIONS = [
        { label: 'SCAN', icon: 'camera', color: colors.primary, route: '/(app)/camera' },
        { label: 'FLEET', icon: 'car', color: colors.secondary, route: '/(app)/vehicles' },
        { label: 'SHOPS', icon: 'map-marker', color: colors.warning, route: '/(app)/repair-centers' },
        { label: 'ECU', icon: 'engine', color: '#6366F1', route: '/(app)/ecu-tuning' },
        { label: 'CONFIG', icon: 'cog', color: colors.textMuted, route: '/(app)/settings' },
    ];

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={colors.backgroundDark} />
            <LinearGradient colors={[colors.backgroundDark, colors.background]} style={StyleSheet.absoluteFillObject} />

            {/* Top glow */}
            <View style={styles.topGlow} />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>

                {/* ─── Header ──────────────────────────────────────── */}
                <View style={styles.header}>
                    <View>
                        <Text style={styles.headerSub}>WELCOME BACK</Text>
                        <Text style={styles.headerName}>{userName.toUpperCase()}</Text>
                    </View>
                    <TouchableOpacity
                        onPress={() => router.push('/(app)/profile')}
                        style={styles.avatarBtn}
                    >
                        <LinearGradient colors={['#00D4FF', '#0099CC']} style={styles.avatarGrad}>
                            <Text style={styles.avatarInit}>{userName.slice(0, 1).toUpperCase()}</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>

                {/* ─── Telemetry Stats ──────────────────────────────── */}
                <View style={styles.statsGrid}>
                    {STATS.map(s => (
                        <View key={s.label} style={[styles.statCard, { borderColor: `${s.color}28` }]}>
                            <View style={[styles.statIconBg, { backgroundColor: `${s.color}15` }]}>
                                <MaterialCommunityIcons name={s.icon as any} size={18} color={s.color} />
                            </View>
                            <Text style={[styles.statValue, { color: s.color }]}>{loading ? '—' : s.value}</Text>
                            <Text style={styles.statLabel}>{s.label}</Text>
                            <View style={[styles.statAccent, { backgroundColor: s.color }]} />
                        </View>
                    ))}
                </View>

                {/* ─── Quick Actions ────────────────────────────────── */}
                <View style={styles.section}>
                    <View style={styles.sectionHead}>
                        <View style={styles.sectionDash} />
                        <Text style={styles.sectionTitle}>QUICK ACCESS</Text>
                    </View>
                    <View style={styles.actionsRow}>
                        {ACTIONS.map(a => (
                            <TouchableOpacity
                                key={a.label}
                                onPress={() => router.push(a.route as any)}
                                style={styles.actionBtn}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.actionIcon, { borderColor: `${a.color}30` }]}>
                                    <MaterialCommunityIcons name={a.icon as any} size={22} color={a.color} />
                                </View>
                                <Text style={[styles.actionLabel, { color: a.color === colors.textMuted ? colors.textMuted : a.color }]}>
                                    {a.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* ─── New Scan CTA ─────────────────────────────────── */}
                <TouchableOpacity
                    onPress={() => router.push('/(app)/camera')}
                    style={styles.scanCtaWrap}
                    activeOpacity={0.85}
                >
                    <LinearGradient
                        colors={['#00D4FF', '#0099CC']}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                        style={styles.scanCta}
                    >
                        <View>
                            <Text style={styles.scanCtaTitle}>START DAMAGE SCAN</Text>
                            <Text style={styles.scanCtaSub}>Capture · Analyse · Estimate</Text>
                        </View>
                        <View style={styles.scanCtaIcon}>
                            <MaterialCommunityIcons name="camera-enhance" size={28} color="#00D4FF" />
                        </View>
                    </LinearGradient>
                </TouchableOpacity>

                {/* ─── Recent Assessments ───────────────────────────── */}
                <View style={styles.section}>
                    <View style={styles.sectionHead}>
                        <View style={styles.sectionDash} />
                        <Text style={styles.sectionTitle}>RECENT ASSESSMENTS</Text>
                        {assessments.length > 3 && (
                            <TouchableOpacity>
                                <Text style={styles.seeAll}>VIEW ALL →</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    {loading ? (
                        <ActivityIndicator color={colors.primary} style={{ marginTop: 20 }} />
                    ) : assessments.length === 0 ? (
                        <View style={styles.empty}>
                            <MaterialCommunityIcons name="radar" size={40} color={colors.textDisabled} />
                            <Text style={styles.emptyText}>NO ASSESSMENTS YET</Text>
                            <Text style={styles.emptySub}>Start your first damage scan</Text>
                        </View>
                    ) : (
                        assessments.slice(0, 5).map(item => (
                            <TouchableOpacity
                                key={item.id}
                                style={styles.assessCard}
                                onPress={() => router.push(`/(app)/assessment/${item.id}` as any)}
                                activeOpacity={0.75}
                            >
                                {/* Left status strip */}
                                <View style={[styles.statusStrip, { backgroundColor: statusColor(item.status) }]} />

                                <View style={styles.assessBody}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.assessVehicle}>
                                            {item.vehicle
                                                ? `${item.vehicle.year} ${item.vehicle.make} ${item.vehicle.model}`
                                                : 'UNKNOWN VEHICLE'}
                                        </Text>
                                        <Text style={styles.assessDate}>
                                            {new Date(item.created_at).toLocaleDateString('en-US', {
                                                month: 'short', day: 'numeric', year: 'numeric'
                                            }).toUpperCase()}
                                        </Text>
                                        <Text style={styles.assessItems}>
                                            {item.damage_items?.length || 0} DAMAGE POINTS
                                        </Text>
                                    </View>
                                    <View style={{ alignItems: 'flex-end', gap: 6 }}>
                                        <Text style={[styles.assessCost, { color: colors.warning }]}>
                                            {fmt(item.total_estimated_cost || 0)}
                                        </Text>
                                        <View style={[styles.assessStatus, { backgroundColor: `${statusColor(item.status)}18` }]}>
                                            <Text style={[styles.assessStatusText, { color: statusColor(item.status) }]}>
                                                {item.status.toUpperCase()}
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                            </TouchableOpacity>
                        ))
                    )}
                </View>
            </ScrollView>
        </View>
    );
}

const STAT_W = (width - spacing.lg * 2 - spacing.sm * 3) / 4;

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.backgroundDark },

    topGlow: {
        position: 'absolute', top: -60, left: width / 2 - 100,
        width: 200, height: 200, borderRadius: 100,
        backgroundColor: 'rgba(0,212,255,0.07)',
    },

    header: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingHorizontal: spacing.lg, paddingTop: 60, paddingBottom: spacing.lg,
    },
    headerSub: { color: colors.textMuted, fontSize: 10, letterSpacing: 3, fontWeight: '600', marginBottom: 4 },
    headerName: { color: colors.text, fontSize: 20, fontWeight: '900', letterSpacing: 2 },
    avatarBtn: {},
    avatarGrad: { width: 42, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', ...shadows.cyan },
    avatarInit: { color: '#080C14', fontWeight: '900', fontSize: 16 },

    // Stats grid 2x2
    statsGrid: {
        flexDirection: 'row', flexWrap: 'wrap',
        paddingHorizontal: spacing.lg, gap: spacing.sm, marginBottom: spacing.lg,
    },
    statCard: {
        width: STAT_W, paddingVertical: spacing.md, paddingHorizontal: spacing.sm,
        borderWidth: 1, borderRadius: radius.md, backgroundColor: colors.surface,
        alignItems: 'center', overflow: 'hidden', position: 'relative',
    },
    statIconBg: { width: 34, height: 34, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
    statValue: { fontSize: 16, fontWeight: '900', marginBottom: 2 },
    statLabel: { color: colors.textMuted, fontSize: 8, letterSpacing: 2, fontWeight: '600', textAlign: 'center' },
    statAccent: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, opacity: 0.6 },

    // Sections
    section: { paddingHorizontal: spacing.lg, marginBottom: spacing.xl },
    sectionHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
    sectionDash: { width: 16, height: 2, backgroundColor: colors.primary, borderRadius: 1 },
    sectionTitle: { color: colors.textMuted, fontSize: 10, fontWeight: '700', letterSpacing: 3, flex: 1 },
    seeAll: { color: colors.primary, fontSize: 10, fontWeight: '700', letterSpacing: 1 },

    // Actions
    actionsRow: { flexDirection: 'row', justifyContent: 'space-between' },
    actionBtn: { alignItems: 'center', gap: spacing.xs },
    actionIcon: {
        width: (width - spacing.lg * 2 - spacing.md * 4) / 5,
        height: (width - spacing.lg * 2 - spacing.md * 4) / 5,
        maxWidth: 56, maxHeight: 56,
        borderRadius: radius.md, borderWidth: 1,
        backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center',
    },
    actionLabel: { fontSize: 9, fontWeight: '700', letterSpacing: 1 },

    // Scan CTA
    scanCtaWrap: { marginHorizontal: spacing.lg, marginBottom: spacing.xl, borderRadius: radius.md, overflow: 'hidden', ...shadows.cyan },
    scanCta: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: spacing.lg, paddingVertical: spacing.lg,
    },
    scanCtaTitle: { color: '#080C14', fontWeight: '900', fontSize: 16, letterSpacing: 2, marginBottom: 4 },
    scanCtaSub: { color: 'rgba(8,12,20,0.65)', fontSize: 11, letterSpacing: 1, fontWeight: '600' },
    scanCtaIcon: {
        width: 56, height: 56, borderRadius: radius.md,
        backgroundColor: 'rgba(8,12,20,0.2)', alignItems: 'center', justifyContent: 'center',
    },

    // Assessment cards
    assessCard: {
        flexDirection: 'row', marginBottom: spacing.sm,
        borderWidth: 1, borderColor: colors.border,
        borderRadius: radius.md, backgroundColor: colors.glass, overflow: 'hidden',
    },
    statusStrip: { width: 3 },
    assessBody: { flex: 1, flexDirection: 'row', padding: spacing.md, gap: spacing.md },
    assessVehicle: { color: colors.text, fontWeight: '700', fontSize: 14, marginBottom: 2 },
    assessDate: { color: colors.textMuted, fontSize: 10, letterSpacing: 1, marginBottom: 2 },
    assessItems: { color: colors.textDisabled, fontSize: 10, letterSpacing: 1 },
    assessCost: { fontWeight: '900', fontSize: 16 },
    assessStatus: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.xs },
    assessStatusText: { fontSize: 9, fontWeight: '800', letterSpacing: 2 },

    empty: { alignItems: 'center', paddingVertical: spacing.xxl },
    emptyText: { color: colors.text, fontWeight: '700', fontSize: 14, letterSpacing: 3, marginTop: spacing.md },
    emptySub: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
});
