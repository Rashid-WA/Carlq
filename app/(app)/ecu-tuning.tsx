import {
    View, StyleSheet, ScrollView, TouchableOpacity,
    Dimensions, ActivityIndicator, Alert, FlatList
} from 'react-native';
import { Text, Surface, Chip } from 'react-native-paper';
import { router } from 'expo-router';
import { useEffect, useState, useCallback } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, radius, shadows } from '../../src/theme';
import {
    TUNING_PROFILES, TUNING_BENEFITS, ECU_BRANDS,
    getUserTuningSessions, createTuningSession, deleteTuningSession, formatStageLabel,
} from '../../src/services/ecuTuning';
import { getUserVehicles } from '../../src/services/vehicles';
import { TuningStage, EcuTuningSession, Vehicle, TuningProfile } from '../../src/types';

const { width } = Dimensions.get('window');

export default function EcuTuning() {
    const [sessions, setSessions] = useState<EcuTuningSession[]>([]);
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [selectedStage, setSelectedStage] = useState<TuningStage>('stage1');
    const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [showVehiclePicker, setShowVehiclePicker] = useState(false);

    const loadData = useCallback(async () => {
        setLoading(true);
        const [sv, ss] = await Promise.all([getUserVehicles(), getUserTuningSessions()]);
        setVehicles(sv);
        setSessions(ss);
        if (sv.length > 0 && !selectedVehicleId) setSelectedVehicleId(sv[0].id);
        setLoading(false);
    }, []);

    useEffect(() => { loadData(); }, [loadData]);

    const handleRequestTune = async () => {
        if (!selectedVehicleId) {
            Alert.alert('No Vehicle', 'Please select a vehicle first or add one in the Vehicles tab.');
            return;
        }
        setSubmitting(true);
        const result = await createTuningSession({
            vehicle_id: selectedVehicleId,
            tuning_stage: selectedStage,
            status: 'pending',
        });
        setSubmitting(false);
        if (result) {
            Alert.alert('✅ Tuning Logged', 'Your ECU tuning request has been logged. A tuner will contact you shortly.');
            loadData();
        } else {
            Alert.alert('Error', 'Failed to log tuning request. Please try again.');
        }
    };

    const handleDelete = (id: string) => {
        Alert.alert('Remove Session', 'Remove this tuning log?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Remove', style: 'destructive', onPress: async () => {
                    await deleteTuningSession(id);
                    loadData();
                }
            },
        ]);
    };

    const selectedVehicle = vehicles.find(v => v.id === selectedVehicleId);
    const selectedProfile = TUNING_PROFILES.find(p => p.id === selectedStage)!;

    const statusColors: Record<string, string> = {
        pending: colors.textMuted,
        scheduled: '#F59E0B',
        completed: '#10B981',
        cancelled: colors.error,
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Header gradient */}
            <LinearGradient colors={['#1E1B4B', '#0F172A']} style={styles.headerBg} />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
                {/* ─── Hero ─────────────────────────────────────────────── */}
                <View style={styles.hero}>
                    <LinearGradient
                        colors={['#4F46E5', '#7C3AED']}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                        style={styles.heroIcon}
                    >
                        <MaterialCommunityIcons name="engine" size={36} color="#FFF" />
                    </LinearGradient>
                    <Text variant="headlineSmall" style={styles.heroTitle}>ECU Tuning</Text>
                    <Text style={styles.heroSubtitle}>
                        Unlock your engine's full potential with a professional ECU remap
                    </Text>
                </View>

                {/* ─── What is ECU Tuning ───────────────────────────────── */}
                <Surface style={styles.infoCard} elevation={0}>
                    <View style={styles.infoRow}>
                        <View style={[styles.infoIconBg, { backgroundColor: '#4F46E520' }]}>
                            <MaterialCommunityIcons name="information" size={20} color="#6366F1" />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.infoTitle}>What is ECU Tuning?</Text>
                            <Text style={styles.infoText}>
                                Electronic Control Unit (ECU) tuning modifies your engine's software to optimise
                                fuel injection, ignition timing, and turbo boost — resulting in more power, better
                                throttle response, and improved fuel economy.
                            </Text>
                        </View>
                    </View>
                </Surface>

                {/* ─── Vehicle Selector ────────────────────────────────── */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Select Vehicle</Text>
                    {vehicles.length === 0 ? (
                        <TouchableOpacity
                            style={styles.addVehicleBtn}
                            onPress={() => router.push('/(app)/vehicles/add')}
                        >
                            <MaterialCommunityIcons name="plus-circle-outline" size={18} color={colors.primary} />
                            <Text style={styles.addVehicleText}>Add a vehicle to continue</Text>
                        </TouchableOpacity>
                    ) : (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.vehicleRow}>
                            {vehicles.map(v => (
                                <TouchableOpacity
                                    key={v.id}
                                    onPress={() => setSelectedVehicleId(v.id)}
                                    style={[
                                        styles.vehicleChip,
                                        selectedVehicleId === v.id && styles.vehicleChipActive
                                    ]}
                                >
                                    <MaterialCommunityIcons
                                        name="car"
                                        size={15}
                                        color={selectedVehicleId === v.id ? '#FFF' : colors.textSecondary}
                                    />
                                    <Text style={[
                                        styles.vehicleChipText,
                                        selectedVehicleId === v.id && { color: '#FFF' }
                                    ]}>
                                        {v.year} {v.make} {v.model}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    )}
                </View>

                {/* ─── Stage Selector ──────────────────────────────────── */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Select Tuning Stage</Text>
                    {TUNING_PROFILES.map((profile) => (
                        <StageCard
                            key={profile.id}
                            profile={profile}
                            selected={selectedStage === profile.id}
                            onPress={() => setSelectedStage(profile.id)}
                        />
                    ))}
                </View>

                {/* ─── Benefits Grid ───────────────────────────────────── */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>What You Gain</Text>
                    <View style={styles.benefitsGrid}>
                        {TUNING_BENEFITS.map((b, i) => (
                            <Surface key={i} style={styles.benefitCard} elevation={0}>
                                <View style={styles.benefitIconBg}>
                                    <MaterialCommunityIcons name={b.icon as any} size={22} color="#6366F1" />
                                </View>
                                <Text style={styles.benefitLabel}>{b.label}</Text>
                                <Text style={styles.benefitDesc}>{b.description}</Text>
                            </Surface>
                        ))}
                    </View>
                </View>

                {/* ─── Request CTA ─────────────────────────────────────── */}
                <View style={[styles.section, { paddingHorizontal: spacing.lg }]}>
                    <LinearGradient
                        colors={selectedProfile.gradient}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                        style={styles.ctaCard}
                    >
                        <View>
                            <Text style={styles.ctaTitle}>
                                {selectedProfile.label} — {selectedProfile.averageCost}
                            </Text>
                            {selectedVehicle && (
                                <Text style={styles.ctaVehicle}>
                                    {selectedVehicle.year} {selectedVehicle.make} {selectedVehicle.model}
                                </Text>
                            )}
                            <Text style={styles.ctaGains}>
                                {selectedProfile.powerGain} · {selectedProfile.torqueGain}
                            </Text>
                        </View>
                        <TouchableOpacity
                            style={styles.ctaButton}
                            onPress={handleRequestTune}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <ActivityIndicator size="small" color="#FFF" />
                            ) : (
                                <>
                                    <MaterialCommunityIcons name="send" size={16} color="#FFF" />
                                    <Text style={styles.ctaButtonText}>Log Tuning Request</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </LinearGradient>
                </View>

                {/* ─── Tuning History ──────────────────────────────────── */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Tuning History</Text>
                    {sessions.length === 0 ? (
                        <Surface style={styles.emptyHistory} elevation={0}>
                            <MaterialCommunityIcons name="history" size={32} color={colors.textMuted} />
                            <Text style={styles.emptyHistoryText}>No tuning sessions yet</Text>
                            <Text style={styles.emptyHistorySubText}>
                                Your logged tuning requests will appear here
                            </Text>
                        </Surface>
                    ) : (
                        sessions.map(session => (
                            <SessionCard
                                key={session.id}
                                session={session}
                                statusColors={statusColors}
                                onDelete={() => handleDelete(session.id)}
                            />
                        ))
                    )}
                </View>

                <View style={{ height: 80 }} />
            </ScrollView>
        </View>
    );
}

// ─── Stage Card Component ─────────────────────────────────────────────────────

function StageCard({ profile, selected, onPress }: {
    profile: TuningProfile;
    selected: boolean;
    onPress: () => void;
}) {
    return (
        <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={styles.stageCardWrapper}>
            <Surface
                style={[styles.stageCard, selected && styles.stageCardSelected]}
                elevation={0}
            >
                {selected && (
                    <LinearGradient
                        colors={profile.gradient}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFillObject}
                    />
                )}
                <View style={styles.stageCardInner}>
                    <View style={styles.stageCardLeft}>
                        <View style={[
                            styles.stageIconBg,
                            { backgroundColor: selected ? 'rgba(255,255,255,0.2)' : `${profile.gradient[0]}20` }
                        ]}>
                            <MaterialCommunityIcons
                                name={profile.icon as any}
                                size={22}
                                color={selected ? '#FFF' : profile.gradient[0]}
                            />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={[styles.stageLabel, selected && { color: '#FFF' }]}>
                                {profile.label}
                            </Text>
                            <Text style={[styles.stageDesc, selected && { color: 'rgba(255,255,255,0.8)' }]} numberOfLines={2}>
                                {profile.description}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.stageRight}>
                        <View style={styles.stageGains}>
                            <Text style={[styles.gainValue, selected && { color: '#FFF' }]}>
                                {profile.powerGain}
                            </Text>
                            <Text style={[styles.gainLabel, selected && { color: 'rgba(255,255,255,0.7)' }]}>Power</Text>
                        </View>
                        <View style={styles.stageGains}>
                            <Text style={[styles.gainValue, selected && { color: '#FFF' }]}>
                                {profile.torqueGain}
                            </Text>
                            <Text style={[styles.gainLabel, selected && { color: 'rgba(255,255,255,0.7)' }]}>Torque</Text>
                        </View>
                        <View style={[
                            styles.riskBadge,
                            { backgroundColor: selected ? 'rgba(255,255,255,0.2)' : `${profile.riskColor}20` }
                        ]}>
                            <Text style={[styles.riskText, { color: selected ? '#FFF' : profile.riskColor }]}>
                                {profile.riskLevel}
                            </Text>
                        </View>
                    </View>
                </View>

                <View style={styles.stageMeta}>
                    <Text style={[styles.stageCost, selected && { color: 'rgba(255,255,255,0.9)' }]}>
                        💰 {profile.averageCost}
                    </Text>
                    <Text style={[styles.stageFuel, selected && { color: 'rgba(255,255,255,0.9)' }]}>
                        ⛽ {profile.fuelEconomy}
                    </Text>
                </View>
            </Surface>
        </TouchableOpacity>
    );
}

// ─── Session Card Component ───────────────────────────────────────────────────

function SessionCard({ session, statusColors, onDelete }: {
    session: EcuTuningSession;
    statusColors: Record<string, string>;
    onDelete: () => void;
}) {
    const stColor = statusColors[session.status] ?? colors.textMuted;
    return (
        <Surface style={styles.historyCard} elevation={0}>
            <View style={styles.historyRow}>
                <View style={[styles.historyIconBg, { backgroundColor: '#4F46E520' }]}>
                    <MaterialCommunityIcons name="engine" size={20} color="#6366F1" />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.historyStage}>{formatStageLabel(session.tuning_stage)}</Text>
                    {session.vehicle && (
                        <Text style={styles.historyVehicle}>
                            {session.vehicle.year} {session.vehicle.make} {session.vehicle.model}
                        </Text>
                    )}
                    <Text style={styles.historyDate}>
                        {new Date(session.created_at).toLocaleDateString('en-US', {
                            month: 'short', day: 'numeric', year: 'numeric'
                        })}
                    </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 8 }}>
                    <View style={[styles.statusBadge, { backgroundColor: `${stColor}20` }]}>
                        <Text style={[styles.statusText, { color: stColor }]}>
                            {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
                        </Text>
                    </View>
                    <TouchableOpacity onPress={onDelete} style={styles.deleteBtn}>
                        <MaterialCommunityIcons name="trash-can-outline" size={16} color={colors.error} />
                    </TouchableOpacity>
                </View>
            </View>
        </Surface>
    );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const CARD_COL_WIDTH = (width - spacing.lg * 2 - spacing.md) / 2;

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
    headerBg: { position: 'absolute', left: 0, right: 0, top: 0, height: 220 },
    scroll: { paddingBottom: 40 },

    // Hero
    hero: { alignItems: 'center', paddingTop: 60, paddingBottom: 28, paddingHorizontal: spacing.lg },
    heroIcon: {
        width: 72, height: 72, borderRadius: 36,
        justifyContent: 'center', alignItems: 'center',
        marginBottom: spacing.md, ...shadows.lg,
    },
    heroTitle: { fontWeight: 'bold', color: colors.text, marginBottom: 6 },
    heroSubtitle: { color: colors.textMuted, textAlign: 'center', lineHeight: 22, maxWidth: 280 },

    // Info card
    infoCard: {
        marginHorizontal: spacing.lg, borderRadius: radius.lg,
        backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.cardBorder,
        padding: spacing.md,
    },
    infoRow: { flexDirection: 'row', gap: spacing.md },
    infoIconBg: {
        width: 36, height: 36, borderRadius: radius.md,
        justifyContent: 'center', alignItems: 'center',
    },
    infoTitle: { fontWeight: '700', color: colors.text, marginBottom: 4, fontSize: 14 },
    infoText: { color: colors.textSecondary, fontSize: 13, lineHeight: 20 },

    // Sections
    section: { marginTop: spacing.xl, paddingHorizontal: spacing.lg },
    sectionTitle: { fontWeight: 'bold', color: colors.text, fontSize: 16, marginBottom: spacing.md },

    // Vehicle
    vehicleRow: { flexDirection: 'row' },
    vehicleChip: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
        borderRadius: radius.full, borderWidth: 1,
        borderColor: colors.cardBorder, backgroundColor: colors.surface,
        marginRight: spacing.sm,
    },
    vehicleChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    vehicleChipText: { color: colors.textSecondary, fontSize: 13, fontWeight: '500' },
    addVehicleBtn: {
        flexDirection: 'row', gap: 8, alignItems: 'center',
        paddingVertical: spacing.md,
    },
    addVehicleText: { color: colors.primary, fontWeight: '600' },

    // Stage cards
    stageCardWrapper: { marginBottom: spacing.md },
    stageCard: {
        borderRadius: radius.lg, borderWidth: 1,
        borderColor: colors.cardBorder, backgroundColor: colors.surface,
        overflow: 'hidden',
    },
    stageCardSelected: { borderColor: 'transparent' },
    stageCardInner: {
        flexDirection: 'row', justifyContent: 'space-between',
        alignItems: 'flex-start', padding: spacing.md, gap: spacing.sm,
    },
    stageCardLeft: { flexDirection: 'row', gap: spacing.sm, flex: 1 },
    stageIconBg: {
        width: 40, height: 40, borderRadius: radius.md,
        justifyContent: 'center', alignItems: 'center',
    },
    stageLabel: { fontWeight: '700', color: colors.text, fontSize: 15, marginBottom: 2 },
    stageDesc: { color: colors.textSecondary, fontSize: 12, lineHeight: 18 },
    stageRight: { alignItems: 'flex-end', gap: 6 },
    stageGains: { alignItems: 'flex-end' },
    gainValue: { fontWeight: '700', color: colors.text, fontSize: 13 },
    gainLabel: { color: colors.textMuted, fontSize: 10 },
    riskBadge: {
        paddingHorizontal: 8, paddingVertical: 2,
        borderRadius: radius.full,
    },
    riskText: { fontSize: 11, fontWeight: '700' },
    stageMeta: {
        flexDirection: 'row', gap: spacing.lg,
        paddingHorizontal: spacing.md, paddingBottom: spacing.md,
    },
    stageCost: { color: colors.textSecondary, fontSize: 12, fontWeight: '500' },
    stageFuel: { color: colors.textSecondary, fontSize: 12, fontWeight: '500' },

    // Benefits
    benefitsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
    benefitCard: {
        width: CARD_COL_WIDTH, padding: spacing.md,
        borderRadius: radius.lg, borderWidth: 1, borderColor: colors.cardBorder,
        backgroundColor: colors.surface,
    },
    benefitIconBg: {
        width: 40, height: 40, borderRadius: radius.md,
        backgroundColor: '#6366F120', justifyContent: 'center',
        alignItems: 'center', marginBottom: spacing.sm,
    },
    benefitLabel: { fontWeight: '700', color: colors.text, fontSize: 13, marginBottom: 2 },
    benefitDesc: { color: colors.textMuted, fontSize: 11, lineHeight: 16 },

    // CTA
    ctaCard: {
        borderRadius: radius.xl, padding: spacing.lg,
        gap: spacing.md, ...shadows.lg,
    },
    ctaTitle: { fontWeight: 'bold', color: '#FFF', fontSize: 18, marginBottom: 2 },
    ctaVehicle: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginBottom: 4 },
    ctaGains: { color: 'rgba(255,255,255,0.9)', fontWeight: '600' },
    ctaButton: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingVertical: spacing.sm, paddingHorizontal: spacing.md,
        borderRadius: radius.md, alignSelf: 'flex-start',
    },
    ctaButtonText: { color: '#FFF', fontWeight: '700', fontSize: 15 },

    // History
    historyCard: {
        marginBottom: spacing.md, borderRadius: radius.lg,
        borderWidth: 1, borderColor: colors.cardBorder,
        backgroundColor: colors.surface, padding: spacing.md,
    },
    historyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
    historyIconBg: {
        width: 40, height: 40, borderRadius: radius.md,
        justifyContent: 'center', alignItems: 'center',
    },
    historyStage: { fontWeight: '700', color: colors.text, fontSize: 14 },
    historyVehicle: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
    historyDate: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
    statusBadge: {
        paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full,
    },
    statusText: { fontSize: 11, fontWeight: '700' },
    deleteBtn: { padding: 4 },

    emptyHistory: {
        alignItems: 'center', paddingVertical: spacing.xl,
        borderRadius: radius.lg, borderWidth: 1,
        borderColor: colors.cardBorder, backgroundColor: colors.surface,
    },
    emptyHistoryText: { color: colors.text, fontWeight: '600', marginTop: spacing.sm },
    emptyHistorySubText: { color: colors.textMuted, fontSize: 13, marginTop: 4, textAlign: 'center', paddingHorizontal: spacing.md },
});
