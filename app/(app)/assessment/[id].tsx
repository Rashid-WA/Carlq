import { View, StyleSheet, Image, ScrollView, Alert, Share, TouchableOpacity, Dimensions } from 'react-native';
import { Text, ActivityIndicator, Divider, IconButton, Menu } from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { supabase } from '../../../src/lib/supabase';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { saveAndShareReport, generateInsuranceReport } from '../../../src/services/reports';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, radius, shadows, gradients } from '../../../src/theme';

const { width } = Dimensions.get('window');

// Status configuration
const STATUS_CONFIG: Record<string, { color: string; icon: string; label: string }> = {
    pending: { color: colors.warning, icon: 'clock-outline', label: 'Pending' },
    processing: { color: colors.info, icon: 'progress-clock', label: 'Processing' },
    completed: { color: colors.success, icon: 'check-circle', label: 'Completed' },
    failed: { color: colors.error, icon: 'alert-circle', label: 'Failed' },
};

// Get severity color based on damage cost
const getSeverityColor = (cost: number) => {
    if (cost >= 1000) return colors.error;
    if (cost >= 500) return colors.warning;
    return colors.success;
};

export default function AssessmentDetails() {
    const { id } = useLocalSearchParams();
    const [assessment, setAssessment] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [reportLoading, setReportLoading] = useState(false);
    const [menuVisible, setMenuVisible] = useState(false);

    useEffect(() => {
        if (id) fetchAssessment(id as string);

        // 1. Supabase Realtime Subscription (Primary)
        const subscription = supabase
            .channel(`assessment-${id}`)
            .on('postgres_changes', {
                event: 'UPDATE',
                schema: 'public',
                table: 'assessments',
                filter: `id=eq.${id}`,
            }, (payload) => {
                fetchAssessment(id as string);
            })
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'damage_items',
                filter: `assessment_id=eq.${id}`,
            }, () => {
                fetchAssessment(id as string);
            })
            .subscribe();

        // 2. Manual Polling Fallback (Backup in case Realtime isn't enabled on the database)
        let interval: NodeJS.Timeout;
        if (assessment?.status === 'processing') {
            interval = setInterval(() => {
                fetchAssessment(id as string);
            }, 3000); // Poll every 3 seconds while processing
        }

        return () => {
            subscription.unsubscribe();
            if (interval) clearInterval(interval);
        };
    }, [id, assessment?.status]);

    async function fetchAssessment(assessmentId: string) {
        const { data: assessmentData, error } = await supabase
            .from('assessments')
            .select(`
                *,
                damage_items (*),
                vehicles (*)
            `)
            .eq('id', assessmentId)
            .single();

        if (error) console.error(error);
        else setAssessment(assessmentData);
        setLoading(false);
    }

    const handleShareReport = async () => {
        setReportLoading(true);
        const result = await saveAndShareReport(id as string);
        setReportLoading(false);

        if (!result.success) {
            Alert.alert('Error', result.error || 'Failed to generate report');
        }
    };

    const handleCopyInsuranceReport = async () => {
        setMenuVisible(false);
        setReportLoading(true);
        try {
            const report = await generateInsuranceReport(id as string);
            await Share.share({
                message: report,
                title: 'Insurance Report',
            });
        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setReportLoading(false);
        }
    };

    const handleFindRepairCenter = () => {
        router.push({
            pathname: '/(app)/repair-centers',
            params: { assessmentId: id }
        });
    };

    if (loading) {
        return (
            <LinearGradient colors={gradients.dark} style={styles.centerContainer}>
                <View style={styles.loadingBox}>
                    <ActivityIndicator size="large" color={colors.primary} />
                    <Text style={styles.loadingText}>Loading assessment...</Text>
                </View>
            </LinearGradient>
        );
    }

    if (!assessment) {
        return (
            <LinearGradient colors={gradients.dark} style={styles.centerContainer}>
                <View style={styles.errorBox}>
                    <MaterialCommunityIcons name="file-alert-outline" size={64} color={colors.textMuted} />
                    <Text style={styles.errorTitle}>Assessment Not Found</Text>
                    <Text style={styles.errorText}>This assessment may have been deleted or doesn't exist.</Text>
                    <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                        <Text style={styles.backButtonText}>Go Back</Text>
                    </TouchableOpacity>
                </View>
            </LinearGradient>
        );
    }

    const laborCost = assessment.labor_cost || Math.round((assessment.total_estimated_cost || 0) * 0.4);
    const partsCost = assessment.parts_cost || Math.round((assessment.total_estimated_cost || 0) * 0.6);
    const statusConfig = STATUS_CONFIG[assessment.status] || STATUS_CONFIG.pending;
    const damageCount = assessment.damage_items?.length || 0;

    return (
        <View style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
                {/* Image Header with Gradient Overlay */}
                <View style={styles.imageContainer}>
                    <Image source={{ uri: assessment.image_url }} style={styles.image} />
                    <LinearGradient
                        colors={['rgba(0,0,0,0.4)', 'transparent', 'rgba(15,23,42,0.95)']}
                        locations={[0, 0.3, 0.9]}
                        style={styles.imageOverlay}
                    />

                    {/* Header Buttons */}
                    <View style={styles.headerButtons}>
                        <TouchableOpacity
                            style={styles.headerBtn}
                            onPress={() => router.back()}
                            activeOpacity={0.8}
                        >
                            <MaterialCommunityIcons name="arrow-left" size={24} color="white" />
                        </TouchableOpacity>

                        <Menu
                            visible={menuVisible}
                            onDismiss={() => setMenuVisible(false)}
                            contentStyle={styles.menuContent}
                            anchor={
                                <TouchableOpacity
                                    style={styles.headerBtn}
                                    onPress={() => setMenuVisible(true)}
                                    activeOpacity={0.8}
                                >
                                    <MaterialCommunityIcons name="dots-vertical" size={24} color="white" />
                                </TouchableOpacity>
                            }
                        >
                            <Menu.Item
                                onPress={handleShareReport}
                                title="Share Report"
                                leadingIcon="share"
                            />
                            <Menu.Item
                                onPress={handleCopyInsuranceReport}
                                title="Insurance Report"
                                leadingIcon="file-document-outline"
                            />
                            <Divider />
                            <Menu.Item
                                onPress={handleFindRepairCenter}
                                title="Find Repair Center"
                                leadingIcon="map-marker"
                            />
                        </Menu>
                    </View>

                    {/* Status Badge */}
                    <View style={[styles.statusBadge, { backgroundColor: statusConfig.color + '20' }]}>
                        <MaterialCommunityIcons name={statusConfig.icon as any} size={16} color={statusConfig.color} />
                        <Text style={[styles.statusText, { color: statusConfig.color }]}>
                            {statusConfig.label}
                        </Text>
                    </View>
                </View>

                {/* Content */}
                <View style={styles.content}>
                    {/* Title Section */}
                    <View style={styles.titleSection}>
                        <Text style={styles.title}>Damage Assessment</Text>
                        <View style={styles.metaRow}>
                            <View style={styles.metaItem}>
                                <MaterialCommunityIcons name="pound" size={14} color={colors.textMuted} />
                                <Text style={styles.metaText}>{assessment.id.slice(0, 8)}</Text>
                            </View>
                            <View style={styles.metaDot} />
                            <View style={styles.metaItem}>
                                <MaterialCommunityIcons name="clock-outline" size={14} color={colors.textMuted} />
                                <Text style={styles.metaText}>
                                    {new Date(assessment.created_at).toLocaleDateString()}
                                </Text>
                            </View>
                            <View style={styles.metaDot} />
                            <View style={styles.metaItem}>
                                <MaterialCommunityIcons name="alert-circle-outline" size={14} color={colors.textMuted} />
                                <Text style={styles.metaText}>{damageCount} damages</Text>
                            </View>
                        </View>
                    </View>

                    {/* AI Processing Banner */}
                    {assessment.status === 'processing' && (
                        <View style={styles.processingBanner}>
                            <ActivityIndicator size="small" color={colors.primary} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.processingTitle}>AI is analyzing your image...</Text>
                                <Text style={styles.processingSubtext}>This usually takes 5-15 seconds</Text>
                            </View>
                        </View>
                    )}

                    {/* Vehicle Card */}
                    {assessment.vehicles && (
                        <View style={styles.vehicleCard}>
                            <LinearGradient
                                colors={['#1E3A5F', '#162D4A']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.vehicleGradient}
                            >
                                <View style={styles.vehicleIcon}>
                                    <MaterialCommunityIcons name="car-sports" size={24} color={colors.primary} />
                                </View>
                                <View style={styles.vehicleInfo}>
                                    <Text style={styles.vehicleTitle}>
                                        {assessment.vehicles.year} {assessment.vehicles.make} {assessment.vehicles.model}
                                    </Text>
                                    {assessment.vehicles.license_plate && (
                                        <Text style={styles.vehiclePlate}>
                                            {assessment.vehicles.license_plate}
                                        </Text>
                                    )}
                                </View>
                                <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textMuted} />
                            </LinearGradient>
                        </View>
                    )}

                    {/* Cost Summary Card */}
                    <View style={styles.costCard}>
                        <LinearGradient
                            colors={gradients.primary}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.costGradient}
                        >
                            <View style={styles.costHeader}>
                                <View>
                                    <Text style={styles.costLabel}>Total Estimated Cost</Text>
                                    <Text style={styles.costAmount}>
                                        ₹{(assessment.total_estimated_cost || 0).toLocaleString('en-IN')}
                                    </Text>
                                </View>
                                <View style={styles.costIconBg}>
                                    <MaterialCommunityIcons name="currency-inr" size={28} color={colors.primary} />
                                </View>
                            </View>

                            <View style={styles.costDivider} />

                            <View style={styles.costBreakdown}>
                                <View style={styles.costItem}>
                                    <View style={[styles.costDot, { backgroundColor: colors.secondary }]} />
                                    <View>
                                        <Text style={styles.costItemLabel}>Parts</Text>
                                        <Text style={styles.costItemValue}>₹{partsCost.toLocaleString('en-IN')}</Text>
                                    </View>
                                </View>
                                <View style={styles.breakdownDivider} />
                                <View style={styles.costItem}>
                                    <View style={[styles.costDot, { backgroundColor: colors.accent }]} />
                                    <View>
                                        <Text style={styles.costItemLabel}>Labor</Text>
                                        <Text style={styles.costItemValue}>₹{laborCost.toLocaleString('en-IN')}</Text>
                                    </View>
                                </View>
                            </View>
                        </LinearGradient>
                    </View>

                    {/* AI Summary Card */}
                    {assessment.status === 'completed' && assessment.ai_response?.overall_assessment && (
                        <View style={styles.summaryCard}>
                            <View style={styles.summaryHeader}>
                                <View style={styles.summaryIconBg}>
                                    <MaterialCommunityIcons name="robot-outline" size={20} color={colors.primary} />
                                </View>
                                <Text style={styles.summaryTitle}>AI Assessment Summary</Text>
                            </View>
                            <Text style={styles.summaryText}>
                                {assessment.ai_response.overall_assessment}
                            </Text>
                        </View>
                    )}

                    {/* Damage Items Section */}
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>Detected Damages</Text>
                            <View style={styles.damageCount}>
                                <Text style={styles.damageCountText}>{damageCount}</Text>
                            </View>
                        </View>

                        {assessment.damage_items && assessment.damage_items.length > 0 ? (
                            <View style={styles.damageList}>
                                {assessment.damage_items.map((item: any, index: number) => {
                                    const severityColor = getSeverityColor(item.estimated_cost);
                                    return (
                                        <View key={index} style={styles.damageItem}>
                                            <View style={[styles.damageIndicator, { backgroundColor: severityColor }]} />
                                            <View style={styles.damageContent}>
                                                <View style={styles.damageHeader}>
                                                    <Text style={styles.damageName}>
                                                        {item.part_name.replace(/_/g, ' ')}
                                                    </Text>
                                                    <Text style={[styles.damageCost, { color: severityColor }]}>
                                                        ₹{item.estimated_cost.toLocaleString('en-IN')}
                                                    </Text>
                                                </View>
                                                <View style={styles.damageDetails}>
                                                    <View style={styles.detailBadge}>
                                                        <MaterialCommunityIcons name="percent" size={12} color={colors.textMuted} />
                                                        <Text style={styles.detailText}>
                                                            {(item.confidence_score * 100).toFixed(0)}% confidence
                                                        </Text>
                                                    </View>
                                                    {item.damage_type && (
                                                        <View style={styles.detailBadge}>
                                                            <MaterialCommunityIcons name="wrench" size={12} color={colors.textMuted} />
                                                            <Text style={styles.detailText}>{item.damage_type}</Text>
                                                        </View>
                                                    )}
                                                </View>
                                            </View>
                                        </View>
                                    );
                                })}
                            </View>
                        ) : (
                            <View style={styles.emptyDamages}>
                                {assessment.status === 'processing' ? (
                                    <>
                                        <ActivityIndicator size="small" color={colors.primary} />
                                        <Text style={styles.emptyText}>Analyzing damage...</Text>
                                    </>
                                ) : (
                                    <>
                                        <MaterialCommunityIcons name="clipboard-check-outline" size={40} color={colors.textMuted} />
                                        <Text style={styles.emptyText}>No damages detected</Text>
                                    </>
                                )}
                            </View>
                        )}
                    </View>

                    {/* Action Buttons */}
                    <View style={styles.actions}>
                        <TouchableOpacity
                            style={[styles.primaryBtn, (reportLoading || assessment.status !== 'completed') && styles.btnDisabled]}
                            onPress={handleShareReport}
                            disabled={reportLoading || assessment.status !== 'completed'}
                            activeOpacity={0.8}
                        >
                            <LinearGradient
                                colors={assessment.status === 'completed' ? gradients.primary : ['#334155', '#1E293B']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.btnGradient}
                            >
                                {reportLoading ? (
                                    <ActivityIndicator size="small" color="white" />
                                ) : (
                                    <MaterialCommunityIcons name="file-document-outline" size={20} color="white" />
                                )}
                                <Text style={styles.primaryBtnText}>Share Report</Text>
                            </LinearGradient>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.secondaryBtn}
                            onPress={handleFindRepairCenter}
                            activeOpacity={0.8}
                        >
                            <MaterialCommunityIcons name="map-marker-radius" size={20} color={colors.primary} />
                            <Text style={styles.secondaryBtnText}>Find Repair Center</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Disclaimer */}
                    <View style={styles.disclaimer}>
                        <MaterialCommunityIcons name="information-outline" size={16} color={colors.textMuted} />
                        <Text style={styles.disclaimerText}>
                            AI-generated estimate. Actual repair costs may vary based on location and labor rates.
                        </Text>
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingBox: {
        alignItems: 'center',
        gap: spacing.md,
    },
    loadingText: {
        color: colors.textSecondary,
        fontSize: 16,
    },
    errorBox: {
        alignItems: 'center',
        padding: spacing.xl,
    },
    errorTitle: {
        color: colors.text,
        fontSize: 18,
        fontWeight: '600',
        marginTop: spacing.md,
    },
    errorText: {
        color: colors.textMuted,
        textAlign: 'center',
        marginTop: spacing.sm,
    },
    backButton: {
        marginTop: spacing.lg,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.lg,
        backgroundColor: colors.primary,
        borderRadius: radius.md,
    },
    backButtonText: {
        color: 'white',
        fontWeight: '600',
    },
    imageContainer: {
        height: 320,
        width: '100%',
        position: 'relative',
    },
    image: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    imageOverlay: {
        ...StyleSheet.absoluteFillObject,
    },
    headerButtons: {
        position: 'absolute',
        top: 50,
        left: spacing.md,
        right: spacing.md,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    headerBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
        ...shadows.sm,
    },
    menuContent: {
        backgroundColor: colors.surface,
        borderRadius: radius.md,
    },
    statusBadge: {
        position: 'absolute',
        bottom: 50,
        right: spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.full,
        gap: spacing.xs,
    },
    statusText: {
        fontSize: 13,
        fontWeight: '600',
    },
    content: {
        marginTop: -30,
        borderTopLeftRadius: radius.xl,
        borderTopRightRadius: radius.xl,
        backgroundColor: colors.background,
        padding: spacing.lg,
        paddingBottom: 50,
    },
    titleSection: {
        marginBottom: spacing.lg,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: spacing.sm,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    metaText: {
        color: colors.textMuted,
        fontSize: 13,
    },
    metaDot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: colors.textMuted,
        marginHorizontal: spacing.sm,
    },
    vehicleCard: {
        marginBottom: spacing.lg,
        borderRadius: radius.lg,
        overflow: 'hidden',
        ...shadows.md,
    },
    vehicleGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
    },
    vehicleIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.primary + '20',
        justifyContent: 'center',
        alignItems: 'center',
    },
    vehicleInfo: {
        flex: 1,
        marginLeft: spacing.md,
    },
    vehicleTitle: {
        color: colors.text,
        fontSize: 16,
        fontWeight: '600',
    },
    vehiclePlate: {
        color: colors.textMuted,
        fontSize: 13,
        marginTop: 2,
    },
    costCard: {
        marginBottom: spacing.lg,
        borderRadius: radius.lg,
        overflow: 'hidden',
        ...shadows.lg,
    },
    costGradient: {
        padding: spacing.lg,
    },
    costHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    costLabel: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 14,
    },
    costAmount: {
        color: 'white',
        fontSize: 32,
        fontWeight: 'bold',
        marginTop: 4,
    },
    costIconBg: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    costDivider: {
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.2)',
        marginVertical: spacing.lg,
    },
    costBreakdown: {
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
    costItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    costDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    costItemLabel: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 12,
    },
    costItemValue: {
        color: 'white',
        fontSize: 18,
        fontWeight: '600',
    },
    breakdownDivider: {
        width: 1,
        height: 40,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    section: {
        marginBottom: spacing.lg,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.text,
    },
    damageCount: {
        backgroundColor: colors.primary + '20',
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: radius.full,
    },
    damageCountText: {
        color: colors.primary,
        fontSize: 13,
        fontWeight: '600',
    },
    damageList: {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        overflow: 'hidden',
    },
    damageItem: {
        flexDirection: 'row',
        padding: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    damageIndicator: {
        width: 4,
        borderRadius: 2,
        marginRight: spacing.md,
    },
    damageContent: {
        flex: 1,
    },
    damageHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.xs,
    },
    damageName: {
        color: colors.text,
        fontSize: 15,
        fontWeight: '500',
        textTransform: 'capitalize',
    },
    damageCost: {
        fontSize: 15,
        fontWeight: '700',
    },
    damageDetails: {
        flexDirection: 'row',
        gap: spacing.md,
    },
    detailBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    detailText: {
        color: colors.textMuted,
        fontSize: 12,
    },
    emptyDamages: {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.xl,
        alignItems: 'center',
        gap: spacing.sm,
    },
    emptyText: {
        color: colors.textMuted,
        fontSize: 14,
    },
    actions: {
        gap: spacing.md,
        marginBottom: spacing.lg,
    },
    primaryBtn: {
        borderRadius: radius.md,
        overflow: 'hidden',
        ...shadows.md,
    },
    btnDisabled: {
        opacity: 0.6,
    },
    btnGradient: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: spacing.md,
        gap: spacing.sm,
    },
    primaryBtnText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
    secondaryBtn: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: spacing.md,
        borderWidth: 1.5,
        borderColor: colors.primary,
        borderRadius: radius.md,
        gap: spacing.sm,
    },
    secondaryBtnText: {
        color: colors.primary,
        fontSize: 16,
        fontWeight: '600',
    },
    disclaimer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.sm,
        backgroundColor: colors.surface,
        padding: spacing.md,
        borderRadius: radius.md,
    },
    disclaimerText: {
        flex: 1,
        color: colors.textMuted,
        fontSize: 12,
        lineHeight: 18,
    },
    summaryCard: {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.lg,
        marginBottom: spacing.md,
        borderLeftWidth: 3,
        borderLeftColor: colors.primary,
    },
    summaryHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginBottom: spacing.sm,
    },
    summaryIconBg: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.primary + '15',
        justifyContent: 'center',
        alignItems: 'center',
    },
    summaryTitle: {
        color: colors.text,
        fontSize: 15,
        fontWeight: '600',
    },
    summaryText: {
        color: colors.textSecondary,
        fontSize: 14,
        lineHeight: 22,
    },
    processingBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        backgroundColor: colors.primary + '15',
        borderRadius: radius.lg,
        padding: spacing.lg,
        marginBottom: spacing.md,
        borderWidth: 1,
        borderColor: colors.primary + '30',
    },
    processingTitle: {
        color: colors.text,
        fontSize: 14,
        fontWeight: '600',
    },
    processingSubtext: {
        color: colors.textMuted,
        fontSize: 12,
        marginTop: 2,
    },
});
