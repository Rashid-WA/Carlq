import { View, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { Text, TextInput, SegmentedButtons, ActivityIndicator } from 'react-native-paper';
import { router } from 'expo-router';
import { useState } from 'react';
import { createVehicle, decodeVIN, VEHICLE_MAKES, VEHICLE_YEARS, VEHICLE_COLORS } from '../../../src/services/vehicles';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, spacing, radius, shadows, gradients } from '../../../src/theme';

export default function AddVehicleScreen() {
    const [loading, setLoading] = useState(false);
    const [vinLoading, setVinLoading] = useState(false);
    const [inputMethod, setInputMethod] = useState<'manual' | 'vin'>('manual');

    // Form fields
    const [make, setMake] = useState('');
    const [model, setModel] = useState('');
    const [year, setYear] = useState(new Date().getFullYear().toString());
    const [vin, setVin] = useState('');
    const [licensePlate, setLicensePlate] = useState('');
    const [color, setColor] = useState('');
    const [mileage, setMileage] = useState('');

    const handleVinLookup = async () => {
        if (vin.length !== 17) {
            Alert.alert('Invalid VIN', 'VIN must be exactly 17 characters');
            return;
        }

        setVinLoading(true);
        const result = await decodeVIN(vin);
        setVinLoading(false);

        if (result) {
            setMake(result.make);
            setModel(result.model);
            setYear(result.year.toString());
            Alert.alert('Success', `Found: ${result.year} ${result.make} ${result.model}`);
        } else {
            Alert.alert('VIN Lookup Failed', 'Could not decode VIN. Please enter details manually.');
        }
    };

    const handleSubmit = async () => {
        if (!make || !model || !year) {
            Alert.alert('Missing Information', 'Please enter make, model, and year');
            return;
        }

        setLoading(true);
        const vehicle = await createVehicle({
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
            Alert.alert('Success', 'Vehicle added successfully');
            router.back();
        } else {
            Alert.alert('Error', 'Failed to add vehicle');
        }
    };

    const isFormValid = make && model && year;

    return (
        <LinearGradient colors={gradients.dark} style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.container}
            >
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => router.back()}
                        activeOpacity={0.7}
                    >
                        <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Add Vehicle</Text>
                    <View style={{ width: 44 }} />
                </View>

                <ScrollView 
                    style={styles.scrollView} 
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Input Method Toggle */}
                    <View style={styles.toggleContainer}>
                        <TouchableOpacity
                            style={[
                                styles.toggleButton,
                                inputMethod === 'manual' && styles.toggleButtonActive
                            ]}
                            onPress={() => setInputMethod('manual')}
                            activeOpacity={0.8}
                        >
                            <MaterialCommunityIcons 
                                name="pencil" 
                                size={20} 
                                color={inputMethod === 'manual' ? colors.primary : colors.textMuted} 
                            />
                            <Text style={[
                                styles.toggleText,
                                inputMethod === 'manual' && styles.toggleTextActive
                            ]}>
                                Manual Entry
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[
                                styles.toggleButton,
                                inputMethod === 'vin' && styles.toggleButtonActive
                            ]}
                            onPress={() => setInputMethod('vin')}
                            activeOpacity={0.8}
                        >
                            <MaterialCommunityIcons 
                                name="barcode-scan" 
                                size={20} 
                                color={inputMethod === 'vin' ? colors.primary : colors.textMuted} 
                            />
                            <Text style={[
                                styles.toggleText,
                                inputMethod === 'vin' && styles.toggleTextActive
                            ]}>
                                VIN Lookup
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* VIN Input Section */}
                    {inputMethod === 'vin' && (
                        <View style={styles.vinSection}>
                            <LinearGradient
                                colors={['#1E3A5F', '#162D4A']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.vinGradient}
                            >
                                <View style={styles.vinHeader}>
                                    <View style={styles.vinIconBg}>
                                        <MaterialCommunityIcons name="barcode" size={24} color={colors.primary} />
                                    </View>
                                    <View style={styles.vinHeaderText}>
                                        <Text style={styles.vinTitle}>VIN Decoder</Text>
                                        <Text style={styles.vinSubtitle}>
                                            Enter your 17-character VIN to auto-fill
                                        </Text>
                                    </View>
                                </View>
                                <TextInput
                                    label="Vehicle Identification Number"
                                    value={vin}
                                    onChangeText={(text) => setVin(text.toUpperCase())}
                                    mode="outlined"
                                    maxLength={17}
                                    autoCapitalize="characters"
                                    style={styles.input}
                                    outlineColor={colors.border}
                                    activeOutlineColor={colors.primary}
                                    textColor={colors.text}
                                    right={<TextInput.Affix text={`${vin.length}/17`} textStyle={{ color: colors.textMuted }} />}
                                />
                                <TouchableOpacity
                                    style={[
                                        styles.vinButton,
                                        (vin.length !== 17 || vinLoading) && styles.buttonDisabled
                                    ]}
                                    onPress={handleVinLookup}
                                    disabled={vin.length !== 17 || vinLoading}
                                    activeOpacity={0.8}
                                >
                                    <LinearGradient
                                        colors={vin.length === 17 ? gradients.secondary : ['#334155', '#1E293B']}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 0 }}
                                        style={styles.vinButtonGradient}
                                    >
                                        {vinLoading ? (
                                            <ActivityIndicator size="small" color="white" />
                                        ) : (
                                            <MaterialCommunityIcons name="magnify" size={20} color="white" />
                                        )}
                                        <Text style={styles.vinButtonText}>Decode VIN</Text>
                                    </LinearGradient>
                                </TouchableOpacity>
                            </LinearGradient>
                        </View>
                    )}

                    {/* Manual Entry Form */}
                    <View style={styles.formSection}>
                        <View style={styles.sectionHeader}>
                            <MaterialCommunityIcons name="car-info" size={20} color={colors.primary} />
                            <Text style={styles.sectionTitle}>Vehicle Details</Text>
                        </View>

                        <TextInput
                            label="Make *"
                            value={make}
                            onChangeText={setMake}
                            mode="outlined"
                            style={styles.input}
                            placeholder="e.g., Toyota, Honda, BMW"
                            outlineColor={colors.border}
                            activeOutlineColor={colors.primary}
                            textColor={colors.text}
                        />

                        <TextInput
                            label="Model *"
                            value={model}
                            onChangeText={setModel}
                            mode="outlined"
                            style={styles.input}
                            placeholder="e.g., Camry, Civic, 3 Series"
                            outlineColor={colors.border}
                            activeOutlineColor={colors.primary}
                            textColor={colors.text}
                        />

                        <TextInput
                            label="Year *"
                            value={year}
                            onChangeText={setYear}
                            mode="outlined"
                            keyboardType="number-pad"
                            maxLength={4}
                            style={styles.input}
                            outlineColor={colors.border}
                            activeOutlineColor={colors.primary}
                            textColor={colors.text}
                        />

                        <TextInput
                            label="Color"
                            value={color}
                            onChangeText={setColor}
                            mode="outlined"
                            style={styles.input}
                            placeholder="e.g., Black, White, Silver"
                            outlineColor={colors.border}
                            activeOutlineColor={colors.primary}
                            textColor={colors.text}
                        />

                        <TextInput
                            label="License Plate"
                            value={licensePlate}
                            onChangeText={(text) => setLicensePlate(text.toUpperCase())}
                            mode="outlined"
                            autoCapitalize="characters"
                            style={styles.input}
                            outlineColor={colors.border}
                            activeOutlineColor={colors.primary}
                            textColor={colors.text}
                        />

                        {inputMethod === 'manual' && (
                            <TextInput
                                label="VIN (Optional)"
                                value={vin}
                                onChangeText={(text) => setVin(text.toUpperCase())}
                                mode="outlined"
                                maxLength={17}
                                autoCapitalize="characters"
                                style={styles.input}
                                outlineColor={colors.border}
                                activeOutlineColor={colors.primary}
                                textColor={colors.text}
                            />
                        )}

                        <TextInput
                            label="Mileage"
                            value={mileage}
                            onChangeText={setMileage}
                            mode="outlined"
                            keyboardType="number-pad"
                            style={styles.input}
                            right={<TextInput.Affix text="mi" textStyle={{ color: colors.textMuted }} />}
                            outlineColor={colors.border}
                            activeOutlineColor={colors.primary}
                            textColor={colors.text}
                        />
                    </View>

                    {/* Submit Button */}
                    <TouchableOpacity
                        style={[styles.submitButton, (!isFormValid || loading) && styles.buttonDisabled]}
                        onPress={handleSubmit}
                        disabled={loading || !isFormValid}
                        activeOpacity={0.8}
                    >
                        <LinearGradient
                            colors={isFormValid ? gradients.primary : ['#334155', '#1E293B']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.submitButtonGradient}
                        >
                            {loading ? (
                                <ActivityIndicator size="small" color="white" />
                            ) : (
                                <MaterialCommunityIcons name="check" size={22} color="white" />
                            )}
                            <Text style={styles.submitButtonText}>Add Vehicle</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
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
        paddingTop: 50,
        paddingHorizontal: spacing.md,
        paddingBottom: spacing.md,
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.text,
    },
    scrollView: {
        flex: 1,
    },
    content: {
        padding: spacing.lg,
        paddingBottom: 50,
    },
    toggleContainer: {
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.xs,
        marginBottom: spacing.lg,
    },
    toggleButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.sm,
        borderRadius: radius.md,
        gap: spacing.sm,
    },
    toggleButtonActive: {
        backgroundColor: colors.primary + '20',
    },
    toggleText: {
        color: colors.textMuted,
        fontSize: 14,
        fontWeight: '500',
    },
    toggleTextActive: {
        color: colors.primary,
    },
    vinSection: {
        marginBottom: spacing.lg,
        borderRadius: radius.lg,
        overflow: 'hidden',
        ...shadows.md,
    },
    vinGradient: {
        padding: spacing.lg,
    },
    vinHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    vinIconBg: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.primary + '20',
        justifyContent: 'center',
        alignItems: 'center',
    },
    vinHeaderText: {
        marginLeft: spacing.md,
    },
    vinTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
    },
    vinSubtitle: {
        fontSize: 13,
        color: colors.textMuted,
        marginTop: 2,
    },
    vinButton: {
        marginTop: spacing.md,
        borderRadius: radius.md,
        overflow: 'hidden',
    },
    vinButtonGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.md,
        gap: spacing.sm,
    },
    vinButtonText: {
        color: 'white',
        fontSize: 15,
        fontWeight: '600',
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    formSection: {
        backgroundColor: colors.surface,
        padding: spacing.lg,
        borderRadius: radius.lg,
        ...shadows.sm,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.lg,
        gap: spacing.sm,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
    },
    input: {
        marginBottom: spacing.md,
        backgroundColor: 'transparent',
    },
    submitButton: {
        marginTop: spacing.xl,
        borderRadius: radius.md,
        overflow: 'hidden',
        ...shadows.lg,
    },
    submitButtonGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.md + 4,
        gap: spacing.sm,
    },
    submitButtonText: {
        color: 'white',
        fontSize: 17,
        fontWeight: '600',
    },
});
