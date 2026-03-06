import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Surface, useTheme, IconButton, Button, Chip, Divider, List, TextInput } from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { getRepairCenterDetails, requestQuote } from '../../../src/services/repairCenters';
import { RepairCenter } from '../../../src/types';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Linking, Platform } from 'react-native';

export default function RepairCenterDetailScreen() {
    const { id, assessmentId } = useLocalSearchParams();
    const theme = useTheme();
    const [center, setCenter] = useState<RepairCenter | null>(null);
    const [loading, setLoading] = useState(true);
    const [showQuoteForm, setShowQuoteForm] = useState(false);
    const [quoteMessage, setQuoteMessage] = useState('');
    const [quoteLoading, setQuoteLoading] = useState(false);

    useEffect(() => {
        if (id) {
            loadCenter(id as string);
        }
    }, [id]);

    async function loadCenter(centerId: string) {
        setLoading(true);
        const data = await getRepairCenterDetails(centerId);
        setCenter(data);
        setLoading(false);
    }

    const handleRequestQuote = async () => {
        if (!center || !assessmentId) return;

        setQuoteLoading(true);
        const result = await requestQuote(center.id, assessmentId as string, quoteMessage);
        setQuoteLoading(false);

        if (result.success) {
            Alert.alert('Quote Requested', 'The repair center will contact you soon with a quote.');
            setShowQuoteForm(false);
            setQuoteMessage('');
        } else {
            Alert.alert('Error', result.error || 'Failed to request quote');
        }
    };

    const openDirections = () => {
        if (!center) return;
        const scheme = Platform.OS === 'ios' ? 'maps:' : 'geo:';
        const url = Platform.OS === 'ios'
            ? `maps:?daddr=${center.latitude},${center.longitude}`
            : `geo:${center.latitude},${center.longitude}?q=${center.latitude},${center.longitude}(${center.name})`;
        Linking.openURL(url);
    };

    const callCenter = () => {
        if (!center) return;
        Linking.openURL(`tel:${center.phone.replace(/[^0-9]/g, '')}`);
    };

    const visitWebsite = () => {
        if (!center?.website) return;
        Linking.openURL(center.website);
    };

    if (loading || !center) {
        return (
            <View style={[styles.container, styles.center]}>
                <Text>Loading...</Text>
            </View>
        );
    }

    return (
        <ScrollView style={styles.container}>
            <LinearGradient
                colors={[theme.colors.primaryContainer, theme.colors.background]}
                style={styles.headerBackground}
            />

            <View style={styles.header}>
                <IconButton icon="arrow-left" onPress={() => router.back()} />
            </View>

            <View style={styles.content}>
                {/* Main Card */}
                <Surface style={styles.mainCard} elevation={2}>
                    <View style={styles.nameRow}>
                        <View style={{ flex: 1 }}>
                            <Text variant="headlineSmall" style={{ fontWeight: 'bold' }}>{center.name}</Text>
                            {center.is_verified && (
                                <Chip icon="check-decagram" compact style={{ marginTop: 8, alignSelf: 'flex-start' }}>
                                    Verified Partner
                                </Chip>
                            )}
                        </View>
                        <View style={styles.ratingBox}>
                            <MaterialCommunityIcons name="star" size={24} color="#F59E0B" />
                            <Text variant="headlineMedium" style={{ fontWeight: 'bold', marginLeft: 4 }}>
                                {center.rating}
                            </Text>
                        </View>
                    </View>

                    <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 8 }}>
                        {center.review_count} reviews
                    </Text>

                    <Divider style={{ marginVertical: 16 }} />

                    <View style={styles.infoRow}>
                        <MaterialCommunityIcons name="map-marker" size={20} color={theme.colors.primary} />
                        <Text variant="bodyMedium" style={{ marginLeft: 12, flex: 1 }}>
                            {center.address}, {center.city}, {center.state} {center.zip_code}
                        </Text>
                    </View>

                    <View style={styles.infoRow}>
                        <MaterialCommunityIcons name="phone" size={20} color={theme.colors.primary} />
                        <Text variant="bodyMedium" style={{ marginLeft: 12 }}>{center.phone}</Text>
                    </View>

                    {center.email && (
                        <View style={styles.infoRow}>
                            <MaterialCommunityIcons name="email" size={20} color={theme.colors.primary} />
                            <Text variant="bodyMedium" style={{ marginLeft: 12 }}>{center.email}</Text>
                        </View>
                    )}

                    <View style={styles.infoRow}>
                        <MaterialCommunityIcons name="currency-usd" size={20} color={theme.colors.secondary} />
                        <Text variant="bodyMedium" style={{ marginLeft: 12 }}>
                            Average Labor Rate: <Text style={{ fontWeight: 'bold', color: theme.colors.secondary }}>
                                ₹{center.average_labor_rate}/hr
                            </Text>
                        </Text>
                    </View>
                </Surface>

                {/* Action Buttons */}
                <View style={styles.actionRow}>
                    <Button
                        mode="contained"
                        icon="directions"
                        onPress={openDirections}
                        style={styles.actionButton}
                    >
                        Directions
                    </Button>
                    <Button
                        mode="outlined"
                        icon="phone"
                        onPress={callCenter}
                        style={styles.actionButton}
                    >
                        Call
                    </Button>
                    {center.website && (
                        <Button
                            mode="outlined"
                            icon="web"
                            onPress={visitWebsite}
                            style={styles.actionButton}
                        >
                            Website
                        </Button>
                    )}
                </View>

                {/* Specialties */}
                <Surface style={styles.sectionCard} elevation={1}>
                    <Text variant="titleMedium" style={styles.sectionTitle}>Specialties</Text>
                    <View style={styles.chipRow}>
                        {center.specialties.map((specialty, idx) => (
                            <Chip key={idx} style={styles.chip}>{specialty}</Chip>
                        ))}
                    </View>
                </Surface>

                {/* Certifications */}
                {
                    center.certifications.length > 0 && (
                        <Surface style={styles.sectionCard} elevation={1}>
                            <Text variant="titleMedium" style={styles.sectionTitle}>Certifications</Text>
                            <View style={styles.chipRow}>
                                {center.certifications.map((cert, idx) => (
                                    <Chip key={idx} icon="certificate" style={styles.chip}>{cert}</Chip>
                                ))}
                            </View>
                        </Surface>
                    )
                }

                {/* Hours */}
                <Surface style={styles.sectionCard} elevation={1}>
                    <Text variant="titleMedium" style={styles.sectionTitle}>Business Hours</Text>
                    <List.Item title="Monday" description={center.hours.monday} />
                    <List.Item title="Tuesday" description={center.hours.tuesday} />
                    <List.Item title="Wednesday" description={center.hours.wednesday} />
                    <List.Item title="Thursday" description={center.hours.thursday} />
                    <List.Item title="Friday" description={center.hours.friday} />
                    <List.Item title="Saturday" description={center.hours.saturday} />
                    <List.Item title="Sunday" description={center.hours.sunday} />
                </Surface>

                {/* Request Quote */}
                {
                    assessmentId && (
                        <Surface style={styles.sectionCard} elevation={1}>
                            <Text variant="titleMedium" style={styles.sectionTitle}>Request a Quote</Text>

                            {showQuoteForm ? (
                                <View>
                                    <TextInput
                                        label="Additional Message (Optional)"
                                        value={quoteMessage}
                                        onChangeText={setQuoteMessage}
                                        mode="outlined"
                                        multiline
                                        numberOfLines={3}
                                        style={{ marginBottom: 16 }}
                                    />
                                    <View style={{ flexDirection: 'row', gap: 12 }}>
                                        <Button
                                            mode="outlined"
                                            onPress={() => setShowQuoteForm(false)}
                                            style={{ flex: 1 }}
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            mode="contained"
                                            onPress={handleRequestQuote}
                                            loading={quoteLoading}
                                            style={{ flex: 1 }}
                                        >
                                            Send Request
                                        </Button>
                                    </View>
                                </View>
                            ) : (
                                <Button
                                    mode="contained"
                                    icon="file-document-outline"
                                    onPress={() => setShowQuoteForm(true)}
                                >
                                    Get Quote for Your Assessment
                                </Button>
                            )}
                        </Surface>
                    )
                }
            </View >
        </ScrollView >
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
        height: 150,
    },
    header: {
        paddingTop: 50,
        paddingHorizontal: 8,
    },
    content: {
        padding: 20,
    },
    mainCard: {
        padding: 20,
        borderRadius: 16,
        backgroundColor: 'rgba(30, 41, 59, 0.9)',
        marginBottom: 16,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    ratingBox: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
    },
    actionRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 20,
    },
    actionButton: {
        flex: 1,
        minWidth: 100,
    },
    sectionCard: {
        padding: 20,
        borderRadius: 16,
        backgroundColor: 'rgba(30, 41, 59, 0.8)',
        marginBottom: 16,
    },
    sectionTitle: {
        fontWeight: 'bold',
        marginBottom: 12,
    },
    chipRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    chip: {
        marginRight: 0,
    },
});
