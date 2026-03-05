import { View, StyleSheet, ScrollView, TouchableOpacity, Linking, Platform, RefreshControl } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { useState, useEffect, useCallback } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, radius, shadows, gradients } from '../../src/theme';
import { searchNearbyRepairCenters, formatDistance } from '../../src/services/mapbox';
import { RepairCenter } from '../../src/types';
import { router } from 'expo-router';

export default function NearbyScreen() {
    const [repairCenters, setRepairCenters] = useState<RepairCenter[]>([]);
    const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        try {
            setErrorMsg(null);
            const result = await searchNearbyRepairCenters(15, 10);
            setRepairCenters(result.centers);
            setUserLocation(result.userLocation);
        } catch (error: any) {
            setErrorMsg(error.message || 'Failed to load nearby centers');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        loadData();
    }, []);

    function openDirections(center: RepairCenter) {
        const label = encodeURIComponent(center.name);
        const { latitude, longitude } = center;
        const url = Platform.select({
            ios: `maps://?daddr=${latitude},${longitude}&q=${label}`,
            android: `geo:${latitude},${longitude}?q=${latitude},${longitude}(${label})`,
        }) || `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

        Linking.canOpenURL(url).then((supported) => {
            if (supported) {
                Linking.openURL(url);
            } else {
                Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`);
            }
        });
    }

    if (loading) {
        return (
            <LinearGradient colors={gradients.dark} style={styles.fullCenter}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.loadingText}>Finding nearby centers...</Text>
            </LinearGradient>
        );
    }

    if (errorMsg) {
        return (
            <LinearGradient colors={gradients.dark} style={styles.fullCenter}>
                <View style={styles.emptyBox}>
                    <MaterialCommunityIcons name="map-marker-off" size={56} color={colors.textMuted} />
                    <Text style={styles.emptyTitle}>Location Unavailable</Text>
                    <Text style={styles.emptyText}>{errorMsg}</Text>
                    <TouchableOpacity style={styles.retryBtn} onPress={() => { setLoading(true); loadData(); }}>
                        <Text style={styles.retryText}>Try Again</Text>
                    </TouchableOpacity>
                </View>
            </LinearGradient>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <LinearGradient colors={gradients.dark} style={styles.container}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        <View style={styles.headerIconWrap}>
                            <MaterialCommunityIcons name="map-marker-radius" size={22} color={colors.primary} />
                        </View>
                        <View>
                            <Text style={styles.headerTitle}>Nearby Repair Centers</Text>
                            <Text style={styles.headerSub}>
                                {repairCenters.length} found{userLocation ? ' near you' : ''}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* List */}
                <ScrollView
                    contentContainerStyle={styles.list}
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
                            <Text style={styles.emptyTitle}>No Centers Found</Text>
                            <Text style={styles.emptyText}>No repair centers found nearby.</Text>
                        </View>
                    ) : (
                        repairCenters.map((center) => (
                            <TouchableOpacity
                                key={center.id}
                                activeOpacity={0.85}
                                onPress={() => router.push(`/(app)/repair-center/${center.id}`)}
                            >
                                <LinearGradient
                                    colors={gradients.card}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                    style={styles.card}
                                >
                                    {/* Top Row */}
                                    <View style={styles.cardTop}>
                                        <View style={styles.cardIconWrap}>
                                            <MaterialCommunityIcons name="car-wrench" size={22} color={colors.primary} />
                                        </View>
                                        <View style={styles.cardInfo}>
                                            <Text style={styles.cardName} numberOfLines={1}>{center.name}</Text>
                                            <Text style={styles.cardAddress} numberOfLines={1}>
                                                {center.address}{center.city ? `, ${center.city}` : ''}
                                            </Text>
                                        </View>
                                        {center.is_verified && (
                                            <MaterialCommunityIcons name="check-decagram" size={18} color={colors.primary} />
                                        )}
                                    </View>

                                    {/* Stats Row */}
                                    <View style={styles.statsRow}>
                                        <View style={styles.stat}>
                                            <MaterialCommunityIcons name="star" size={14} color={colors.accent} />
                                            <Text style={styles.statText}>{center.rating.toFixed(1)}</Text>
                                            {center.review_count > 0 && (
                                                <Text style={styles.statMuted}>({center.review_count})</Text>
                                            )}
                                        </View>
                                        {center.distance != null && (
                                            <View style={styles.stat}>
                                                <MaterialCommunityIcons name="map-marker-distance" size={14} color={colors.textMuted} />
                                                <Text style={styles.statText}>{formatDistance(center.distance)}</Text>
                                            </View>
                                        )}
                                        <View style={styles.stat}>
                                            <MaterialCommunityIcons name="currency-usd" size={14} color={colors.textMuted} />
                                            <Text style={styles.statText}>${center.average_labor_rate}/hr</Text>
                                        </View>
                                    </View>

                                    {/* Specialties */}
                                    {center.specialties?.length > 0 && (
                                        <View style={styles.tagsRow}>
                                            {center.specialties.slice(0, 3).map((s) => (
                                                <View key={s} style={styles.tag}>
                                                    <Text style={styles.tagText}>{s}</Text>
                                                </View>
                                            ))}
                                        </View>
                                    )}

                                    {/* Actions */}
                                    <View style={styles.actions}>
                                        <TouchableOpacity
                                            style={styles.dirBtn}
                                            onPress={() => openDirections(center)}
                                            activeOpacity={0.8}
                                        >
                                            <MaterialCommunityIcons name="directions" size={16} color="#FFF" />
                                            <Text style={styles.dirBtnText}>Directions</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={styles.viewBtn}
                                            onPress={() => router.push(`/(app)/repair-center/${center.id}`)}
                                            activeOpacity={0.8}
                                        >
                                            <Text style={styles.viewBtnText}>View Details</Text>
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
    container: {
        flex: 1,
    },
    fullCenter: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: spacing.md,
    },
    loadingText: {
        color: colors.textSecondary,
        fontSize: 15,
        marginTop: spacing.sm,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        paddingBottom: spacing.sm,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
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
    headerTitle: {
        color: colors.text,
        fontSize: 17,
        fontWeight: '700',
    },
    headerSub: {
        color: colors.textMuted,
        fontSize: 13,
        marginTop: 1,
    },
    list: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        gap: spacing.md,
    },
    card: {
        borderRadius: radius.lg,
        padding: spacing.md,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        gap: spacing.sm,
        marginBottom: spacing.md,
        ...shadows.md,
    },
    cardTop: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    cardIconWrap: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: colors.primary + '22',
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardInfo: {
        flex: 1,
    },
    cardName: {
        color: colors.text,
        fontSize: 15,
        fontWeight: '600',
    },
    cardAddress: {
        color: colors.textMuted,
        fontSize: 12,
        marginTop: 2,
    },
    statsRow: {
        flexDirection: 'row',
        gap: spacing.md,
        flexWrap: 'wrap',
    },
    stat: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    statText: {
        color: colors.textSecondary,
        fontSize: 13,
        fontWeight: '500',
    },
    statMuted: {
        color: colors.textMuted,
        fontSize: 12,
    },
    tagsRow: {
        flexDirection: 'row',
        gap: spacing.xs,
        flexWrap: 'wrap',
    },
    tag: {
        backgroundColor: colors.primary + '18',
        borderRadius: radius.sm,
        paddingHorizontal: spacing.sm,
        paddingVertical: 3,
        borderWidth: 1,
        borderColor: colors.primary + '30',
    },
    tagText: {
        color: colors.primary,
        fontSize: 11,
        fontWeight: '500',
    },
    actions: {
        flexDirection: 'row',
        gap: spacing.sm,
        marginTop: spacing.xs,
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
    viewBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        borderWidth: 1,
        borderColor: colors.primary + '50',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.md,
        flex: 1,
        justifyContent: 'center',
    },
    viewBtnText: {
        color: colors.primary,
        fontSize: 13,
        fontWeight: '600',
    },
    emptyBox: {
        alignItems: 'center',
        padding: spacing.xl,
        gap: spacing.sm,
        marginTop: spacing.xl,
    },
    emptyTitle: {
        color: colors.text,
        fontSize: 18,
        fontWeight: '600',
        marginTop: spacing.sm,
    },
    emptyText: {
        color: colors.textMuted,
        textAlign: 'center',
        fontSize: 14,
        lineHeight: 20,
    },
    retryBtn: {
        marginTop: spacing.md,
        backgroundColor: colors.primary,
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.sm,
        borderRadius: radius.md,
    },
    retryText: {
        color: '#FFF',
        fontWeight: '600',
        fontSize: 14,
    },
});
