import { View, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, TextInput, Button, Surface, useTheme, IconButton } from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { useState, useEffect } from 'react';
import { getVehicleById, updateVehicle } from '../../../../src/services/vehicles';
import { Vehicle } from '../../../../src/types';
import { LinearGradient } from 'expo-linear-gradient';

export default function EditVehicleScreen() {
    const { id } = useLocalSearchParams();
    const theme = useTheme();
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);

    // Form fields
    const [make, setMake] = useState('');
    const [model, setModel] = useState('');
    const [year, setYear] = useState('');
    const [vin, setVin] = useState('');
    const [licensePlate, setLicensePlate] = useState('');
    const [color, setColor] = useState('');
    const [mileage, setMileage] = useState('');

    useEffect(() => {
        if (id) {
            loadVehicle(id as string);
        }
    }, [id]);

    async function loadVehicle(vehicleId: string) {
        const vehicle = await getVehicleById(vehicleId);
        if (vehicle) {
            setMake(vehicle.make);
            setModel(vehicle.model);
            setYear(vehicle.year.toString());
            setVin(vehicle.vin || '');
            setLicensePlate(vehicle.license_plate || '');
            setColor(vehicle.color || '');
            setMileage(vehicle.mileage?.toString() || '');
        }
        setInitialLoading(false);
    }

    const handleSubmit = async () => {
        if (!make || !model || !year) {
            Alert.alert('Missing Information', 'Please enter make, model, and year');
            return;
        }

        setLoading(true);
        const vehicle = await updateVehicle(id as string, {
            make,
            model,
            year: parseInt(year),
            vin: vin || undefined,
            license_plate: licensePlate || undefined,
            color: color || undefined,
            mileage: mileage ? parseInt(mileage) : undefined,
        });
        setLoading(false);

        if (vehicle) {
            Alert.alert('Success', 'Vehicle updated successfully');
            router.back();
        } else {
            Alert.alert('Error', 'Failed to update vehicle');
        }
    };

    if (initialLoading) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <Text>Loading...</Text>
            </View>
        );
    }

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.container}
        >
            <LinearGradient
                colors={[theme.colors.primaryContainer, theme.colors.background]}
                style={styles.headerBackground}
            />

            <View style={styles.header}>
                <IconButton
                    icon="arrow-left"
                    onPress={() => router.back()}
                />
                <Text variant="headlineSmall" style={styles.headerTitle}>Edit Vehicle</Text>
                <View style={{ width: 48 }} />
            </View>

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
                <Surface style={styles.formSection} elevation={1}>
                    <Text variant="titleMedium" style={styles.sectionTitle}>Vehicle Details</Text>

                    <TextInput
                        label="Make *"
                        value={make}
                        onChangeText={setMake}
                        mode="outlined"
                        style={styles.input}
                    />

                    <TextInput
                        label="Model *"
                        value={model}
                        onChangeText={setModel}
                        mode="outlined"
                        style={styles.input}
                    />

                    <TextInput
                        label="Year *"
                        value={year}
                        onChangeText={setYear}
                        mode="outlined"
                        keyboardType="number-pad"
                        maxLength={4}
                        style={styles.input}
                    />

                    <TextInput
                        label="Color"
                        value={color}
                        onChangeText={setColor}
                        mode="outlined"
                        style={styles.input}
                    />

                    <TextInput
                        label="License Plate"
                        value={licensePlate}
                        onChangeText={(text) => setLicensePlate(text.toUpperCase())}
                        mode="outlined"
                        autoCapitalize="characters"
                        style={styles.input}
                    />

                    <TextInput
                        label="VIN"
                        value={vin}
                        onChangeText={(text) => setVin(text.toUpperCase())}
                        mode="outlined"
                        maxLength={17}
                        autoCapitalize="characters"
                        style={styles.input}
                    />

                    <TextInput
                        label="Mileage"
                        value={mileage}
                        onChangeText={setMileage}
                        mode="outlined"
                        keyboardType="number-pad"
                        style={styles.input}
                        right={<TextInput.Affix text="km" />}
                    />
                </Surface>

                <Button
                    mode="contained"
                    onPress={handleSubmit}
                    loading={loading}
                    disabled={loading || !make || !model || !year}
                    style={styles.submitButton}
                    contentStyle={styles.submitButtonContent}
                    icon="check"
                >
                    Save Changes
                </Button>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    headerBackground: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        height: 150,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 50,
        paddingHorizontal: 8,
    },
    headerTitle: {
        fontWeight: 'bold',
    },
    scrollView: {
        flex: 1,
    },
    content: {
        padding: 20,
        paddingBottom: 40,
    },
    formSection: {
        padding: 20,
        borderRadius: 16,
        backgroundColor: 'rgba(30, 41, 59, 0.8)',
    },
    sectionTitle: {
        fontWeight: 'bold',
        marginBottom: 16,
    },
    input: {
        marginBottom: 16,
        backgroundColor: 'transparent',
    },
    submitButton: {
        marginTop: 24,
        borderRadius: 12,
    },
    submitButtonContent: {
        paddingVertical: 8,
    },
});
