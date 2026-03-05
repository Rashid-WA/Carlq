import { View, StyleSheet, ScrollView, Alert, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Text, Divider } from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { getVehicleById, deleteVehicle } from '../../../src/services/vehicles';
import { Vehicle } from '../../../src/types';
import { supabase } from '../../../src/lib/supabase';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, radius, shadows, gradients } from '../../../src/theme';

export default function VehicleDetailScreen() {
    const { id } = useLocalSearchParams();
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [assessmentCount, setAssessmentCount] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (id) {
            loadVehicle(id as string);
        }
    }, [id]);

    async function loadVehicle(vehicleId: string) {
        setLoading(true);
        const data = await getVehicleById(vehicleId);
        setVehicle(data);

        if (data) {
            const { count } = await supabase
                .from('assessments')
                .select('*', { count: 'exact', head: true })
                .eq('vehicle_id', vehicleId);
            setAssessmentCount(count || 0);
        }

        setLoading(false);
    }

    const handleDelete = () => {
        Alert.alert(
            'Delete Vehicle',
            'Are you sure you want to delete this vehicle? This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        if (vehicle) {
                            const success = await deleteVehicle(vehicle.id);
                            if (success) {
                                router.back();
                            } else {
                                Alert.alert('Error', 'Failed to delete vehicle');
                            }
                        }
                    }
                }
            ]
        );
    };

    if (loading) {
        return (
            <LinearGradient colors={gradients.dark} style={styles.centerContainer}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.loadingText}>Loading vehicle...</Text>
            </LinearGradient>
        );
    }

    if (!vehicle) {
        return (
            <LinearGradient colors={gradients.dark} style={styles.centerContainer}>
                <View style={styles.errorBox}>
                    <MaterialCommunityIcons name="car-off" size={64} color={colors.textMuted} />
                    <Text style={styles.errorTitle}>Vehicle Not Found</Text>
                    <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                        <Text style={styles.backBtnText}>Go Back</Text>
                    </TouchableOpacity>
                </View>
            </LinearGradient>
        );
    }

    const DetailRow = ({ icon, label, value }: { icon: string; label: string; value: string }) => (
        <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
                <MaterialCommunityIcons name={icon as any} size={20} color={colors.primary} />
            </View>
            <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>{label}</Text>
                <Text style={styles.detailValue}>{value || 'Not provided'}</Text>
            </View>
        </View>
    );

    return (
        <LinearGradient colors={gradients.dark} style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity
                        style={styles.headerBtn}
                        onPress={() => router.back()}
                        activeOpacity={0.7}
                    >
                        <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.headerBtn}
                        onPress={() => router.push(`/(app)/vehicles/edit/${vehicle.id}`)}
                        activeOpacity={0.7}
                    >
                        <MaterialCommunityIcons name="pencil" size={22} color={colors.text} />
                    </TouchableOpacity>
                </View>

                {/* Vehicle Hero Card */}
                <View style={styles.content}>
                    <View style={styles.heroCard}>
                        <LinearGradient
                            colors={gradients.primary}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.heroGradient}
                        >
                            <View style={styles.heroIconBg}>
                                <MaterialCommunityIcons name="car-sports" size={44} color={colors.primary} />
                            </View>
                            <Text style={styles.heroYear}>{vehicle.year}</Text>
                            <Text style={styles.heroMake}>{vehicle.make}</Text>
                            <Text style={styles.heroModel}>{vehicle.model}</Text>
                            {vehicle.color && (
                                <View style={styles.colorBadge}>
                                    <MaterialCommunityIcons name="palette" size={14} color="white" />
                                    <Text style={styles.colorText}>{vehicle.color}</Text>
                                </View>
                            )}
                        </LinearGradient>
                    </View>

                    {/* Stats Row */}
                    <View style={styles.statsRow}>
                        <View style={styles.statCard}>
                            <LinearGradient
                                colors={['#1E3A5F', '#162D4A']}
                                style={styles.statGradient}
                            >
                                <MaterialCommunityIcons name="file-document-multiple" size={24} color={colors.secondary} />
                                <Text style={styles.statValue}>{assessmentCount}</Text>
                                <Text style={styles.statLabel}>Assessments</Text>
                            </LinearGradient>
                        </View>
                        <View style={styles.statCard}>
                            <LinearGradient
                                colors={['#1E3A5F', '#162D4A']}
                                style={styles.statGradient}
                            >
                                <MaterialCommunityIcons name="speedometer" size={24} color={colors.accent} />
                                <Text style={styles.statValue}>
                                    {vehicle.mileage ? `${(vehicle.mileage / 1000).toFixed(0)}K` : '--'}
                                </Text>
                                <Text style={styles.statLabel}>Miles</Text>
                            </LinearGradient>
                        </View>
                    </View>

                    {/* Details Section */}
                    <View style={styles.detailsCard}>
                        <View style={styles.detailsHeader}>
                            <MaterialCommunityIcons name="information-outline" size={20} color={colors.primary} />
                            <Text style={styles.detailsTitle}>Vehicle Details</Text>
                        </View>
                        
                        <DetailRow icon="barcode" label="VIN" value={vehicle.vin || ''} />
                        <Divider style={styles.divider} />
                        <DetailRow icon="card-text-outline" label="License Plate" value={vehicle.license_plate || ''} />
                        <Divider style={styles.divider} />
                        <DetailRow icon="speedometer" label="Mileage" value={vehicle.mileage ? `${vehicle.mileage.toLocaleString()} miles` : ''} />
                        <Divider style={styles.divider} />
                        <DetailRow icon="calendar" label="Added On" value={new Date(vehicle.created_at).toLocaleDateString()} />
                    </View>

                    {/* Actions */}
                    <View style={styles.actions}>
                        <TouchableOpacity
                            style={styles.primaryBtn}
                            onPress={() => router.push({
                                pathname: '/(app)/camera',
                                params: { vehicleId: vehicle.id }
                            })}
                            activeOpacity={0.8}
                        >
                            <LinearGradient
                                colors={gradients.primary}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.primaryBtnGradient}
                            >
                                <MaterialCommunityIcons name="camera" size={22} color="white" />
                                <Text style={styles.primaryBtnText}>New Assessment</Text>
                            </LinearGradient>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.dangerBtn}
                            onPress={handleDelete}
                            activeOpacity={0.7}
                        >
                            <MaterialCommunityIcons name="delete-outline" size={20} color={colors.error} />
                            <Text style={styles.dangerBtnText}>Delete Vehicle</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        color: colors.textSecondary,
        marginTop: spacing.md,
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
        marginBottom: spacing.lg,
    },
    backBtn: {
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.lg,
        backgroundColor: colors.primary,
        borderRadius: radius.md,
    },
    backBtnText: {
        color: 'white',
        fontWeight: '600',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingTop: 50,
        paddingHorizontal: spacing.md,
    },
    headerBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        padding: spacing.lg,
        paddingBottom: 50,
    },
    heroCard: {
        borderRadius: radius.xl,
        overflow: 'hidden',
        marginBottom: spacing.lg,
        ...shadows.lg,
    },
    heroGradient: {
        padding: spacing.xl,
        alignItems: 'center',
    },
    heroIconBg: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    heroYear: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 16,
        fontWeight: '500',
    },
    heroMake: {
        color: 'white',
        fontSize: 28,
        fontWeight: 'bold',
        marginTop: 4,
    },
    heroModel: {
        color: 'white',
        fontSize: 22,
        fontWeight: '600',
        opacity: 0.9,
    },
    colorBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: radius.full,
        marginTop: spacing.md,
        gap: spacing.xs,
    },
    colorText: {
        color: 'white',
        fontSize: 13,
    },
    statsRow: {
        flexDirection: 'row',
        gap: spacing.md,
        marginBottom: spacing.lg,
    },
    statCard: {
        flex: 1,
        borderRadius: radius.lg,
        overflow: 'hidden',
        ...shadows.md,
    },
    statGradient: {
        padding: spacing.lg,
        alignItems: 'center',
    },
    statValue: {
        color: colors.text,
        fontSize: 24,
        fontWeight: 'bold',
        marginTop: spacing.sm,
    },
    statLabel: {
        color: colors.textMuted,
        fontSize: 12,
        marginTop: 2,
    },
    detailsCard: {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.lg,
        marginBottom: spacing.lg,
        ...shadows.sm,
    },
    detailsHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginBottom: spacing.lg,
    },
    detailsTitle: {
        color: colors.text,
        fontSize: 16,
        fontWeight: '600',
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.sm,
    },
    detailIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.primary + '15',
        justifyContent: 'center',
        alignItems: 'center',
    },
    detailContent: {
        marginLeft: spacing.md,
    },
    detailLabel: {
        color: colors.textMuted,
        fontSize: 12,
    },
    detailValue: {
        color: colors.text,
        fontSize: 15,
        fontWeight: '500',
        marginTop: 2,
    },
    divider: {
        backgroundColor: colors.border,
        marginVertical: spacing.xs,
    },
    actions: {
        gap: spacing.md,
    },
    primaryBtn: {
        borderRadius: radius.md,
        overflow: 'hidden',
        ...shadows.md,
    },
    primaryBtnGradient: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: spacing.md + 4,
        gap: spacing.sm,
    },
    primaryBtnText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
    dangerBtn: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: spacing.md,
        borderWidth: 1.5,
        borderColor: colors.error,
        borderRadius: radius.md,
        gap: spacing.sm,
    },
    dangerBtnText: {
        color: colors.error,
        fontSize: 15,
        fontWeight: '600',
    },
});
