import { View, StyleSheet, ScrollView, Linking, Platform, TouchableOpacity, RefreshControl } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { useState, useEffect, useCallback } from 'react';
import { searchNearbyRepairCenters, formatDistance, getDirectionsUrl } from '../../src/services/mapbox';
import { RepairCenter } from '../../src/types';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, radius, gradients, shadows } from '../../src/theme';
import { router, useLocalSearchParams } from 'expo-router';

export default function RepairCenters() {
    const { assessmentId } = useLocalSearchParams<{ assessmentId?: string }>();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [repairCenters, setRepairCenters] = useState<RepairCenter[]>([]);
    const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);

    useEffect(() => {
        loadRepairCenters();
    }, []);

    async function loadRepairCenters() {
        setErrorMsg(null);
        try {
            const result = await searchNearbyRepairCenters(25, 20);
            setRepairCenters(result.centers);
            setUserLocation(result.userLocation);
        } catch (error: any) {
            setErrorMsg(error.message || 'Failed to load repair centers');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        loadRepairCenters();
    }, []);

    const openDirections = (center: RepairCenter) => {
        const platform = Platform.OS as 'ios' | 'android';
        const url = getDirectionsUrl(center.latitude, center.longitude, center.name, platform);
        Linking.openURL(url).catch(() =>
            Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${center.latitude},${center.longitude}`)
        );
    };

    const callCenter = (phone: string) => {
        const cleaned = phone.replace(/\D/g, '');
        if (cleaned) Linking.openURL(`tel:${cleaned}`);
    };

    const openWebsite = (website: string) => {
        if (website) Linking.openURL(website.startsWith('http') ? website : `https://${website}`);
    };

    if (loading) {
        return (
            <LinearGradient colors={gradients.dark} style={styles.fullCenter}>
                <View style={styles.loadingIcon}>
                    <MaterialCommunityIcons name="map-search-outline" size={48} color={colors.primary} />
                </View>
                <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />
                <Text style={styles.loadingText}>Finding repair centers near you...</Text>
                <Text style={styles.loadingSubtext}>Using your location to find the best options</Text>
            </LinearGradient>
        );
    }

    if (errorMsg) {
        return (
            <LinearGradient colors={gradients.dark} style={styles.fullCenter}>
                <View style={styles.errorIconWrap}>
                    <MaterialCommunityIcons name="map-marker-off" size={56} color={colors.error} />
                </View>
                <Text style={styles.errorTitle}>Location Access Required</Text>
                <Text style={styles.errorText}>{errorMsg}</Text>
                <TouchableOpacity onPress={() => { setLoading(true); loadRepairCenters(); }} activeOpacity={0.8}>
                    <LinearGradient colors={gradients.primary} style={styles.retryButton} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                        <MaterialCommunityIcons name="refresh" size={20} color="#FFF" />
                        <Text style={styles.retryText}>Try Again</Text>
                    </LinearGradient>
                </TouchableOpacity>
            </LinearGradient>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <LinearGradient colors={gradients.dark} style={styles.container}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.headerIconWrap}>
                        <MaterialCommunityIcons name="map-marker-radius" size={22} color={colors.primary} />
                    </View>
                    <View style={styles.headerContent}>
                        <Text style={styles.headerTitle}>Repair Centers Nearby</Text>
                        <Text style={styles.headerSubtitle}>
                            {repairCenters.length} location{repairCenters.length !== 1 ? 's' : ''} found{userLocation ? ' near you' : ''}
                        </Text>
                    </View>
                </View>

                {/* List */}
                <ScrollView
                    style={styles.scroll}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                >
                    {repairCenters.length === 0 ? (
                        <View style={styles.emptyBox}>
                            <MaterialCommunityIcons name="toolbox-outline" size={56} color={colors.textMuted} />
                            <Text style={styles.errorTitle}>No Centers Found</Text>
                            <Text style={styles.errorText}>No repair centers found nearby. Pull down to refresh.</Text>
                        </View>
                    ) : (
                        repairCenters.map((center) => (
                            <TouchableOpacity
                                key={center.id}
                                onPress={() => router.push({
                                    pathname: `/(app)/repair-center/${center.id}`,
                                    params: assessmentId ? { assessmentId } : undefined
                                })}
                                activeOpacity={0.85}
                            >
                                <LinearGradient colors={gradients.card} style={styles.card}>
                                    {/* Card Header */}
                                    <View style={styles.cardHeader}>
                                        <View style={styles.cardIconBg}>
                                            <MaterialCommunityIcons name="car-wrench" size={24} color={colors.primary} />
                                        </View>
                                        <View style={styles.cardInfo}>
                                            <Text style={styles.cardTitle} numberOfLines={1}>{center.name}</Text>
                                            <Text style={styles.cardAddress} numberOfLines={1}>
                                                {center.address}{center.city ? `, ${center.city}` : ''}
                                            </Text>
                                        </View>
                                        {center.is_verified && (
                                            <MaterialCommunityIcons name="check-decagram" size={18} color={colors.secondary} />
                                        )}
                                    </View>

                                    {/* Stats Row */}
                                    <View style={styles.statsRow}>
                                        <View style={styles.stat}>
                                            <MaterialCommunityIcons name="star" size={15} color={colors.accent} />
                                            <Text style={styles.statValue}>{center.rating.toFixed(1)}</Text>
                                            {center.review_count > 0 && (
                                                <Text style={styles.statLabel}>({center.review_count})</Text>
                                            )}
                                        </View>
                                        <View style={styles.statDivider} />
                                        {center.distance != null && (
                                            <>
                                                <View style={styles.stat}>
                                                    <MaterialCommunityIcons name="map-marker-distance" size={15} color={colors.secondary} />
                                                    <Text style={styles.statValue}>{formatDistance(center.distance)}</Text>
                                                </View>
                                                <View style={styles.statDivider} />
                                            </>
                                        )}
                                        <View style={styles.stat}>
                                            <MaterialCommunityIcons name="currency-usd" size={15} color={colors.primary} />
                                            <Text style={styles.statValue}>₹{center.average_labor_rate}/hr</Text>
                                        </View>
                                    </View>

                                    {/* Specialties */}
                                    {center.specialties?.length > 0 && (
                                        <View style={styles.chips}>
                                            {center.specialties.slice(0, 3).map((s) => (
                                                <View key={s} style={styles.chip}>
                                                    <Text style={styles.chipText}>{s}</Text>
                                                </View>
                                            ))}
                                        </View>
                                    )}

                                    {/* Actions */}
                                    <View style={styles.actions}>
                                        <TouchableOpacity style={styles.dirBtn} onPress={() => openDirections(center)} activeOpacity={0.8}>
                                            <MaterialCommunityIcons name="directions" size={16} color="#FFF" />
                                            <Text style={styles.dirBtnText}>Directions</Text>
                                        </TouchableOpacity>
                                        {center.phone ? (
                                            <TouchableOpacity style={styles.iconBtn} onPress={() => callCenter(center.phone)}>
                                                <MaterialCommunityIcons name="phone" size={18} color={colors.secondary} />
                                            </TouchableOpacity>
                                        ) : null}
                                        {center.website ? (
                                            <TouchableOpacity style={styles.iconBtn} onPress={() => openWebsite(center.website!)}>
                                                <MaterialCommunityIcons name="web" size={18} color={colors.primary} />
                                            </TouchableOpacity>
                                        ) : null}
                                        <TouchableOpacity style={styles.detailBtn} onPress={() => router.push({
                                            pathname: `/(app)/repair-center/${center.id}`,
                                            params: assessmentId ? { assessmentId } : undefined
                                        })}>
                                            <Text style={styles.detailBtnText}>Details</Text>
                                            <MaterialCommunityIcons name="chevron-right" size={16} color={colors.primary} />
                                        </TouchableOpacity>
                                    </View>
                                </LinearGradient>
                            </TouchableOpacity>
                        ))
                    )}
                    <View style={{ height: 32 }} />
                </ScrollView>
            </LinearGradient>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    fullCenter: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
        gap: spacing.sm,
    },
    loadingIcon: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: colors.primary + '15',
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        fontSize: 17,
        fontWeight: '600',
        color: colors.text,
        marginTop: 12,
        textAlign: 'center',
    },
    loadingSubtext: {
        fontSize: 13,
        color: colors.textMuted,
        textAlign: 'center',
    },
    errorIconWrap: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: colors.error + '15',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    errorTitle: {
        fontSize: 19,
        fontWeight: '700',
        color: colors.text,
        textAlign: 'center',
    },
    errorText: {
        fontSize: 14,
        color: colors.textMuted,
        textAlign: 'center',
        lineHeight: 20,
    },
    retryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.md,
        borderRadius: radius.lg,
        gap: 8,
        marginTop: spacing.md,
    },
    retryText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#FFF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        paddingBottom: spacing.sm,
        gap: spacing.sm,
    },
    headerIconWrap: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.primary + '22',
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerContent: { flex: 1 },
    headerTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: colors.text,
    },
    headerSubtitle: {
        fontSize: 13,
        color: colors.textMuted,
        marginTop: 1,
    },
    scroll: { flex: 1 },
    scrollContent: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
    },
    emptyBox: {
        alignItems: 'center',
        padding: spacing.xl,
        gap: spacing.sm,
        marginTop: spacing.xl,
    },
    card: {
        borderRadius: radius.lg,
        padding: spacing.md,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        marginBottom: spacing.md,
        gap: spacing.sm,
        ...shadows.md,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    cardIconBg: {
        width: 46,
        height: 46,
        borderRadius: 23,
        backgroundColor: colors.primary + '22',
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardInfo: { flex: 1 },
    cardTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
    },
    cardAddress: {
        fontSize: 12,
        color: colors.textMuted,
        marginTop: 2,
    },
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.sm,
        borderRadius: radius.sm,
        backgroundColor: colors.background,
    },
    stat: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
    },
    statValue: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.text,
    },
    statLabel: {
        fontSize: 11,
        color: colors.textMuted,
    },
    statDivider: {
        width: 1,
        height: 18,
        backgroundColor: colors.border,
    },
    chips: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.xs,
    },
    chip: {
        paddingHorizontal: spacing.sm,
        paddingVertical: 3,
        borderRadius: radius.sm,
        backgroundColor: colors.primary + '18',
        borderWidth: 1,
        borderColor: colors.primary + '30',
    },
    chipText: {
        fontSize: 11,
        color: colors.primary,
        fontWeight: '500',
    },
    actions: {
        flexDirection: 'row',
        gap: spacing.sm,
        marginTop: spacing.xs,
        alignItems: 'center',
    },
    dirBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: colors.primary,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.md,
        flex: 1,
        justifyContent: 'center',
    },
    dirBtnText: {
        color: '#FFF',
        fontSize: 13,
        fontWeight: '600',
    },
    iconBtn: {
        width: 38,
        height: 38,
        borderRadius: radius.md,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.border,
    },
    detailBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.sm,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.primary + '50',
    },
    detailBtnText: {
        color: colors.primary,
        fontSize: 13,
        fontWeight: '600',
    },
});
