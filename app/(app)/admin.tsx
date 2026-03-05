import { View, StyleSheet, ScrollView, RefreshControl, Share } from 'react-native';
import { Text, Surface, useTheme, Card, DataTable, Button, Divider, IconButton, Avatar } from 'react-native-paper';
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../../src/lib/supabase';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';

interface AdminStats {
    totalUsers: number;
    totalAssessments: number;
    totalVehicles: number;
    assessmentsToday: number;
    completedAssessments: number;
    failedAssessments: number;
    totalRevenue: number;
    averageCost: number;
}

interface RecentAssessment {
    id: string;
    created_at: string;
    status: string;
    total_estimated_cost: number;
    user_email: string;
}

export default function AdminDashboard() {
    const theme = useTheme();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    const [stats, setStats] = useState<AdminStats>({
        totalUsers: 0,
        totalAssessments: 0,
        totalVehicles: 0,
        assessmentsToday: 0,
        completedAssessments: 0,
        failedAssessments: 0,
        totalRevenue: 0,
        averageCost: 0,
    });
    const [recentAssessments, setRecentAssessments] = useState<RecentAssessment[]>([]);

    const fetchAdminData = useCallback(async () => {
        setRefreshing(true);
        try {
            // Check if user is admin
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                router.replace('/');
                return;
            }

            // Check admin status from user_profiles table
            const { data: profile } = await supabase
                .from('user_profiles')
                .select('is_admin')
                .eq('user_id', user.id)
                .single();

            if (!profile?.is_admin) {
                setIsAdmin(false);
                setLoading(false);
                return;
            }
            setIsAdmin(true);

            // Fetch stats
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // Total users (from auth.users - requires admin access in Supabase)
            // For demo, we'll count from assessments table
            const { count: userCount } = await supabase
                .from('assessments')
                .select('user_id', { count: 'exact', head: true });

            // Total assessments
            const { count: assessmentCount } = await supabase
                .from('assessments')
                .select('*', { count: 'exact', head: true });

            // Completed assessments
            const { count: completedCount } = await supabase
                .from('assessments')
                .select('*', { count: 'exact', head: true })
                .eq('status', 'completed');

            // Failed assessments
            const { count: failedCount } = await supabase
                .from('assessments')
                .select('*', { count: 'exact', head: true })
                .eq('status', 'failed');

            // Today's assessments
            const { count: todayCount } = await supabase
                .from('assessments')
                .select('*', { count: 'exact', head: true })
                .gte('created_at', today.toISOString());

            // Total vehicles
            const { count: vehicleCount } = await supabase
                .from('vehicles')
                .select('*', { count: 'exact', head: true });

            // Calculate total revenue and average
            const { data: costData } = await supabase
                .from('assessments')
                .select('total_estimated_cost')
                .eq('status', 'completed');

            const totalRevenue = costData?.reduce((sum, a) => sum + (a.total_estimated_cost || 0), 0) || 0;
            const averageCost = costData?.length ? totalRevenue / costData.length : 0;

            setStats({
                totalUsers: userCount || 0,
                totalAssessments: assessmentCount || 0,
                totalVehicles: vehicleCount || 0,
                assessmentsToday: todayCount || 0,
                completedAssessments: completedCount || 0,
                failedAssessments: failedCount || 0,
                totalRevenue,
                averageCost,
            });

            // Fetch recent assessments
            const { data: recent } = await supabase
                .from('assessments')
                .select('id, created_at, status, total_estimated_cost, user_id')
                .order('created_at', { ascending: false })
                .limit(10);

            setRecentAssessments(recent?.map(a => ({
                ...a,
                user_email: a.user_id?.slice(0, 8) + '...',
            })) || []);

        } catch (error) {
            console.error('Error fetching admin data:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchAdminData();
    }, [fetchAdminData]);

    async function exportAdminData() {
        const csvHeader = 'assessment_id,status,total_estimated_cost,created_at,user_email';
        const csvRows = recentAssessments.map((item) => {
            return `${item.id},${item.status},${item.total_estimated_cost || 0},${item.created_at},${item.user_email}`;
        });

        const summary = [
            `Total Users: ${stats.totalUsers}`,
            `Total Assessments: ${stats.totalAssessments}`,
            `Completed: ${stats.completedAssessments}`,
            `Failed: ${stats.failedAssessments}`,
            `Total Revenue: ${stats.totalRevenue}`,
            `Average Cost: ${stats.averageCost}`,
        ].join('\n');

        const payload = `${summary}\n\n${csvHeader}\n${csvRows.join('\n')}`;

        await Share.share({
            title: 'CarIQ Admin Export',
            message: payload,
        });
    }

    if (loading) {
        return (
            <View style={[styles.container, styles.center]}>
                <Text>Loading admin dashboard...</Text>
            </View>
        );
    }

    if (!isAdmin) {
        return (
            <View style={[styles.container, styles.center]}>
                <MaterialCommunityIcons name="shield-lock" size={64} color={theme.colors.error} />
                <Text variant="headlineSmall" style={{ marginTop: 16 }}>Access Denied</Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 8 }}>
                    You don't have admin privileges
                </Text>
                <Button mode="contained" onPress={() => router.back()} style={{ marginTop: 24 }}>
                    Go Back
                </Button>
            </View>
        );
    }

    const StatCard = ({ title, value, icon, color }: { title: string; value: string | number; icon: string; color: string }) => (
        <Surface style={styles.statCard} elevation={1}>
            <MaterialCommunityIcons name={icon as any} size={28} color={color} />
            <Text variant="headlineMedium" style={[styles.statValue, { color }]}>{value}</Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{title}</Text>
        </Surface>
    );

    return (
        <ScrollView
            style={styles.container}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={fetchAdminData} />
            }
        >
            <LinearGradient
                colors={['#7C3AED', theme.colors.background]}
                style={styles.headerBackground}
            />

            <View style={styles.header}>
                <View>
                    <Text variant="headlineMedium" style={styles.headerTitle}>Admin Dashboard</Text>
                    <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                        CarIQ Analytics & Management
                    </Text>
                </View>
                <Avatar.Icon size={48} icon="shield-crown" style={{ backgroundColor: '#7C3AED' }} />
            </View>

            <View style={styles.content}>
                {/* Stats Grid */}
                <View style={styles.statsGrid}>
                    <StatCard
                        title="Total Users"
                        value={stats.totalUsers}
                        icon="account-group"
                        color={theme.colors.primary}
                    />
                    <StatCard
                        title="Assessments"
                        value={stats.totalAssessments}
                        icon="file-document"
                        color={theme.colors.secondary}
                    />
                    <StatCard
                        title="Today"
                        value={stats.assessmentsToday}
                        icon="calendar-today"
                        color="#F59E0B"
                    />
                    <StatCard
                        title="Vehicles"
                        value={stats.totalVehicles}
                        icon="car"
                        color="#8B5CF6"
                    />
                </View>

                {/* Revenue Card */}
                <Surface style={styles.revenueCard} elevation={2}>
                    <View style={styles.revenueHeader}>
                        <View>
                            <Text variant="titleMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                                Total Estimated Repairs
                            </Text>
                            <Text variant="displaySmall" style={{ fontWeight: 'bold', color: theme.colors.secondary }}>
                                ${stats.totalRevenue.toLocaleString()}
                            </Text>
                        </View>
                        <MaterialCommunityIcons name="cash-multiple" size={48} color={theme.colors.secondary} />
                    </View>
                    <Divider style={{ marginVertical: 16 }} />
                    <View style={styles.revenueStats}>
                        <View style={styles.revenueStat}>
                            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>Avg. Cost</Text>
                            <Text variant="titleLarge" style={{ fontWeight: 'bold' }}>
                                ${Math.round(stats.averageCost).toLocaleString()}
                            </Text>
                        </View>
                        <View style={styles.revenueStat}>
                            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>Success Rate</Text>
                            <Text variant="titleLarge" style={{ fontWeight: 'bold', color: theme.colors.secondary }}>
                                {stats.totalAssessments ? Math.round((stats.completedAssessments / stats.totalAssessments) * 100) : 0}%
                            </Text>
                        </View>
                        <View style={styles.revenueStat}>
                            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>Failed</Text>
                            <Text variant="titleLarge" style={{ fontWeight: 'bold', color: theme.colors.error }}>
                                {stats.failedAssessments}
                            </Text>
                        </View>
                    </View>
                </Surface>

                {/* Recent Assessments */}
                <Text variant="titleLarge" style={styles.sectionTitle}>Recent Assessments</Text>
                <Surface style={styles.tableCard} elevation={1}>
                    <DataTable>
                        <DataTable.Header>
                            <DataTable.Title>ID</DataTable.Title>
                            <DataTable.Title>Status</DataTable.Title>
                            <DataTable.Title numeric>Cost</DataTable.Title>
                            <DataTable.Title numeric>Date</DataTable.Title>
                        </DataTable.Header>

                        {recentAssessments.map((assessment) => (
                            <DataTable.Row key={assessment.id}>
                                <DataTable.Cell>{assessment.id.slice(0, 6)}...</DataTable.Cell>
                                <DataTable.Cell>
                                    <Text style={{
                                        color: assessment.status === 'completed'
                                            ? theme.colors.secondary
                                            : assessment.status === 'failed'
                                                ? theme.colors.error
                                                : theme.colors.primary
                                    }}>
                                        {assessment.status}
                                    </Text>
                                </DataTable.Cell>
                                <DataTable.Cell numeric>
                                    ${assessment.total_estimated_cost || 0}
                                </DataTable.Cell>
                                <DataTable.Cell numeric>
                                    {new Date(assessment.created_at).toLocaleDateString()}
                                </DataTable.Cell>
                            </DataTable.Row>
                        ))}
                    </DataTable>
                </Surface>

                {/* Admin Actions */}
                <Text variant="titleLarge" style={styles.sectionTitle}>Quick Actions</Text>
                <View style={styles.actionsGrid}>
                    <Button
                        mode="outlined"
                        icon="database-export"
                        onPress={exportAdminData}
                        style={styles.actionButton}
                    >
                        Export Data
                    </Button>
                    <Button
                        mode="outlined"
                        icon="cog"
                        onPress={() => router.push('/(app)/settings')}
                        style={styles.actionButton}
                    >
                        Settings
                    </Button>
                    <Button
                        mode="outlined"
                        icon="refresh"
                        onPress={fetchAdminData}
                        style={styles.actionButton}
                    >
                        Refresh
                    </Button>
                </View>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    center: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerBackground: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        height: 200,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 60,
        paddingBottom: 20,
    },
    headerTitle: {
        fontWeight: 'bold',
    },
    content: {
        padding: 20,
    },
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 20,
    },
    statCard: {
        flex: 1,
        minWidth: '45%',
        padding: 16,
        borderRadius: 16,
        alignItems: 'center',
        backgroundColor: 'rgba(30, 41, 59, 0.9)',
    },
    statValue: {
        fontWeight: 'bold',
        marginTop: 8,
    },
    revenueCard: {
        padding: 20,
        borderRadius: 16,
        backgroundColor: 'rgba(30, 41, 59, 0.9)',
        marginBottom: 24,
    },
    revenueHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    revenueStats: {
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
    revenueStat: {
        alignItems: 'center',
    },
    sectionTitle: {
        fontWeight: 'bold',
        marginBottom: 16,
    },
    tableCard: {
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: 'rgba(30, 41, 59, 0.9)',
        marginBottom: 24,
    },
    actionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 40,
    },
    actionButton: {
        flex: 1,
        minWidth: '30%',
    },
});
