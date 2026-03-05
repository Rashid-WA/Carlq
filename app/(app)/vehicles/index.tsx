import { View, StyleSheet, FlatList, RefreshControl, Alert, TouchableOpacity, Platform } from 'react-native';
import { Text, FAB, IconButton, Menu, Divider } from 'react-native-paper';
import { router } from 'expo-router';
import { useEffect, useState, useCallback } from 'react';
import { getUserVehicles, deleteVehicle } from '../../../src/services/vehicles';
import { Vehicle } from '../../../src/types';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, radius, shadows, gradients } from '../../../src/theme';

export default function VehiclesScreen() {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [menuVisible, setMenuVisible] = useState<string | null>(null);

    const fetchVehicles = useCallback(async () => {
        setRefreshing(true);
        const data = await getUserVehicles();
        setVehicles(data);
        setRefreshing(false);
    }, []);

    useEffect(() => {
        fetchVehicles();
    }, [fetchVehicles]);

    const handleDelete = async (id: string) => {
        Alert.alert(
            'Delete Vehicle',
            'Are you sure you want to delete this vehicle?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        const success = await deleteVehicle(id);
                        if (success) {
                            setVehicles(vehicles.filter(v => v.id !== id));
                        } else {
                            Alert.alert('Error', 'Failed to delete vehicle');
                        }
                    }
                }
            ]
        );
        setMenuVisible(null);
    };

    const getVehicleIcon = (make: string): string => {
        const luxuryMakes = ['BMW', 'Mercedes-Benz', 'Audi', 'Lexus', 'Porsche'];
        const truckMakes = ['Ford', 'Chevrolet', 'GMC', 'Ram', 'Toyota'];
        
        if (luxuryMakes.some(m => make.toLowerCase().includes(m.toLowerCase()))) {
            return 'car-sports';
        }
        if (truckMakes.some(m => make.toLowerCase().includes(m.toLowerCase()))) {
            return 'truck';
        }
        return 'car';
    };

    const VehicleCard = ({ item }: { item: Vehicle }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => router.push(`/(app)/vehicles/${item.id}`)}
            activeOpacity={0.8}
        >
            <LinearGradient
                colors={gradients.card}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.cardGradient}
            >
                <View style={styles.cardIcon}>
                    <MaterialCommunityIcons 
                        name={getVehicleIcon(item.make) as any} 
                        size={26} 
                        color={colors.primary} 
                    />
                </View>
                <View style={styles.cardDetails}>
                    <Text style={styles.cardTitle}>
                        {item.year} {item.make} {item.model}
                    </Text>
                    <Text style={styles.cardSubtitle}>
                        {item.color && `${item.color} • `}
                        {item.license_plate || 'No plate'}
                    </Text>
                    {item.vin && (
                        <Text style={styles.cardVin}>
                            VIN: {item.vin.slice(0, 11)}...
                        </Text>
                    )}
                </View>
                <Menu
                    visible={menuVisible === item.id}
                    onDismiss={() => setMenuVisible(null)}
                    contentStyle={styles.menuContent}
                    anchor={
                        <TouchableOpacity
                            style={styles.menuButton}
                            onPress={() => setMenuVisible(item.id)}
                        >
                            <MaterialCommunityIcons name="dots-vertical" size={20} color={colors.textMuted} />
                        </TouchableOpacity>
                    }
                >
                    <Menu.Item
                        onPress={() => {
                            setMenuVisible(null);
                            router.push(`/(app)/vehicles/edit/${item.id}`);
                        }}
                        title="Edit"
                        leadingIcon="pencil"
                    />
                    <Divider />
                    <Menu.Item
                        onPress={() => handleDelete(item.id)}
                        title="Delete"
                        leadingIcon="delete"
                        titleStyle={{ color: colors.error }}
                    />
                </Menu>
            </LinearGradient>
        </TouchableOpacity>
    );

    return (
        <LinearGradient colors={gradients.dark} style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>My Vehicles</Text>
                    <Text style={styles.headerSubtitle}>
                        {vehicles.length} vehicle{vehicles.length !== 1 ? 's' : ''} registered
                    </Text>
                </View>
                <TouchableOpacity 
                    style={styles.addButton}
                    onPress={() => router.push('/(app)/vehicles/add')}
                    activeOpacity={0.8}
                >
                    <LinearGradient
                        colors={gradients.primary}
                        style={styles.addButtonGradient}
                    >
                        <MaterialCommunityIcons name="plus" size={22} color="white" />
                    </LinearGradient>
                </TouchableOpacity>
            </View>

            <FlatList
                data={vehicles}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => <VehicleCard item={item} />}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={fetchVehicles}
                        tintColor={colors.primary}
                    />
                }
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <View style={styles.emptyIconBg}>
                            <MaterialCommunityIcons
                                name="car-off"
                                size={48}
                                color={colors.textMuted}
                            />
                        </View>
                        <Text style={styles.emptyTitle}>No Vehicles Added</Text>
                        <Text style={styles.emptyText}>
                            Add your vehicles to get more accurate damage estimates and track repair history
                        </Text>
                        <TouchableOpacity
                            style={styles.emptyButton}
                            onPress={() => router.push('/(app)/vehicles/add')}
                            activeOpacity={0.8}
                        >
                            <LinearGradient
                                colors={gradients.primary}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.emptyButtonGradient}
                            >
                                <MaterialCommunityIcons name="plus" size={20} color="white" />
                                <Text style={styles.emptyButtonText}>Add Your First Vehicle</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                }
            />

            <FAB
                icon="plus"
                style={styles.fab}
                color="white"
                label="Add Vehicle"
                onPress={() => router.push('/(app)/vehicles/add')}
            />
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingTop: 60,
        paddingBottom: spacing.lg,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: colors.text,
    },
    headerSubtitle: {
        fontSize: 14,
        color: colors.textMuted,
        marginTop: 4,
    },
    addButton: {
        borderRadius: radius.md,
        overflow: 'hidden',
        ...shadows.md,
    },
    addButtonGradient: {
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        padding: spacing.md,
        paddingBottom: 100,
    },
    card: {
        marginBottom: spacing.md,
        borderRadius: radius.lg,
        overflow: 'hidden',
        ...shadows.md,
    },
    cardGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
    },
    cardIcon: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: colors.primary + '20',
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardDetails: {
        flex: 1,
        marginLeft: spacing.md,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
    },
    cardSubtitle: {
        fontSize: 13,
        color: colors.textSecondary,
        marginTop: 2,
    },
    cardVin: {
        fontSize: 11,
        color: colors.textMuted,
        marginTop: 4,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    menuButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    menuContent: {
        backgroundColor: colors.surface,
        borderRadius: radius.md,
    },
    fab: {
        position: 'absolute',
        margin: spacing.lg,
        right: 0,
        bottom: 0,
        borderRadius: 30,
        backgroundColor: colors.primary,
        ...shadows.lg,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 80,
        paddingHorizontal: spacing.xl,
    },
    emptyIconBg: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: colors.text,
        marginBottom: spacing.sm,
    },
    emptyText: {
        fontSize: 14,
        color: colors.textMuted,
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: spacing.xl,
    },
    emptyButton: {
        borderRadius: radius.md,
        overflow: 'hidden',
        ...shadows.md,
    },
    emptyButtonGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        gap: spacing.sm,
    },
    emptyButtonText: {
        color: 'white',
        fontSize: 15,
        fontWeight: '600',
    },
});
