import { View, StyleSheet, Image, Alert, ScrollView, Modal, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, IconButton, RadioButton, Divider, ActivityIndicator } from 'react-native-paper';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useState, useRef, useEffect } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../../src/lib/supabase';
import { router, useLocalSearchParams } from 'expo-router';
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { analyzeDamage } from '../../src/services/analysis';
import { getUserVehicles } from '../../src/services/vehicles';
import { Vehicle } from '../../src/types';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, radius, shadows, gradients } from '../../src/theme';

export default function CameraScreen() {
    const { vehicleId: preselectedVehicleId } = useLocalSearchParams();
    const [permission, requestPermission] = useCameraPermissions();
    const [cameraType, setCameraType] = useState('back');
    const [image, setImage] = useState<string | null>(null);
    const [imageBase64, setImageBase64] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
    const [showVehicleSelector, setShowVehicleSelector] = useState(false);
    const cameraRef = useRef<CameraView>(null);

    useEffect(() => {
        loadVehicles();
    }, []);

    useEffect(() => {
        if (preselectedVehicleId) {
            setSelectedVehicleId(preselectedVehicleId as string);
        }
    }, [preselectedVehicleId]);

    async function loadVehicles() {
        const data = await getUserVehicles();
        setVehicles(data);
        if (data.length === 1) {
            setSelectedVehicleId(data[0].id);
        }
    }

    if (!permission) return <View style={styles.container} />;

    if (!permission.granted) {
        return (
            <LinearGradient colors={gradients.dark} style={styles.permissionContainer}>
                <View style={styles.permissionBox}>
                    <View style={styles.permissionIcon}>
                        <MaterialCommunityIcons name="camera-off" size={48} color={colors.textMuted} />
                    </View>
                    <Text style={styles.permissionTitle}>Camera Access Required</Text>
                    <Text style={styles.permissionText}>
                        We need camera permission to capture damage photos for analysis
                    </Text>
                    <TouchableOpacity
                        style={styles.permissionButton}
                        onPress={requestPermission}
                        activeOpacity={0.8}
                    >
                        <LinearGradient
                            colors={gradients.primary}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.permissionButtonGradient}
                        >
                            <MaterialCommunityIcons name="camera" size={20} color="white" />
                            <Text style={styles.permissionButtonText}>Grant Permission</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            </LinearGradient>
        );
    }

    async function takePicture() {
        if (cameraRef.current) {
            try {
                const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.3 });
                if (photo) {
                    setImage(photo.uri);
                    setImageBase64(photo.base64 || null);
                }
            } catch (err: any) {
                console.error('Failed to take picture:', err);
                Alert.alert('Camera Error', 'Failed to capture photo. Please try again.');
            }
        }
    }

    async function pickImage() {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                quality: 0.3,
                base64: true,
            });

            if (!result.canceled && result.assets && result.assets.length > 0) {
                const asset = result.assets[0];
                setImage(asset.uri);
                setImageBase64(asset.base64 || null);
            }
        } catch (err: any) {
            console.error('Failed to pick image:', err);
            Alert.alert('Error', 'Failed to open image library. Please try again.');
        }
    }

    async function uploadImage() {
        if (!image) return;
        setUploading(true);

        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('User not found');

            const fileName = `${user.id}/${Date.now()}.jpg`;

            // Get base64 data - prefer already-captured base64 from camera/picker
            let base64Data = imageBase64;
            if (!base64Data) {
                try {
                    base64Data = await FileSystem.readAsStringAsync(image, {
                        encoding: FileSystem.EncodingType.Base64
                    });
                } catch (readError: any) {
                    // If direct read fails (e.g., content:// URI), try copying first
                    console.log('Direct read failed, trying copy approach...');
                    const tempUri = FileSystem.cacheDirectory + `upload_${Date.now()}.jpg`;
                    await FileSystem.copyAsync({ from: image, to: tempUri });
                    base64Data = await FileSystem.readAsStringAsync(tempUri, {
                        encoding: FileSystem.EncodingType.Base64
                    });
                    // Clean up temp file
                    try { await FileSystem.deleteAsync(tempUri, { idempotent: true }); } catch { }
                }
            }

            if (!base64Data) {
                throw new Error('Could not read image data. Please try taking a new photo.');
            }

            const { data, error } = await supabase.storage
                .from('vehicle-images')
                .upload(fileName, decode(base64Data), {
                    contentType: 'image/jpeg',
                });

            if (error) throw error;

            const publicUrl = supabase.storage.from('vehicle-images').getPublicUrl(fileName).data.publicUrl;

            const { data: assessmentData, error: assessmentError } = await supabase
                .from('assessments')
                .insert({
                    user_id: user.id,
                    vehicle_id: selectedVehicleId || null,
                    status: 'processing',
                    image_url: publicUrl,
                })
                .select()
                .single();

            if (assessmentError) throw assessmentError;

            // Start AI analysis in background
            analyzeDamage(assessmentData.id, publicUrl, selectedVehicleId || undefined).then(() => {
                console.log('[CarIQ] Analysis finished for', assessmentData.id);
            }).catch((err) => {
                console.error('[CarIQ] Analysis error:', err);
            });

            Alert.alert('Success', 'Image uploaded! AI is analyzing your damage...');
            router.replace(`/(app)/assessment/${assessmentData.id}`);

        } catch (error: any) {
            console.error('[CarIQ] Upload failed:', error);
            Alert.alert('Upload Failed', error.message || 'An unexpected error occurred. Please try again.');
        } finally {
            setUploading(false);
        }
    }

    const selectedVehicle = vehicles.find(v => v.id === selectedVehicleId);

    // Preview screen after taking/selecting photo
    if (image) {
        return (
            <View style={styles.container}>
                <Image source={{ uri: image }} style={styles.preview} />

                {/* Gradient overlay at top */}
                <LinearGradient
                    colors={['rgba(15,23,42,0.95)', 'transparent']}
                    style={styles.topOverlay}
                />

                {/* Vehicle selector overlay */}
                <View style={styles.vehicleOverlay}>
                    <Text style={styles.vehicleLabel}>Selected Vehicle</Text>
                    {selectedVehicle ? (
                        <TouchableOpacity
                            style={styles.vehicleButton}
                            onPress={() => setShowVehicleSelector(true)}
                            activeOpacity={0.8}
                        >
                            <View style={styles.vehicleIconBg}>
                                <MaterialCommunityIcons name="car" size={18} color={colors.primary} />
                            </View>
                            <Text style={styles.vehicleText}>
                                {selectedVehicle.year} {selectedVehicle.make} {selectedVehicle.model}
                            </Text>
                            <MaterialCommunityIcons name="chevron-down" size={20} color={colors.textMuted} />
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity
                            style={styles.vehicleButton}
                            onPress={() => setShowVehicleSelector(true)}
                            activeOpacity={0.8}
                        >
                            <View style={[styles.vehicleIconBg, { backgroundColor: colors.textMuted + '20' }]}>
                                <MaterialCommunityIcons name="plus" size={18} color={colors.textMuted} />
                            </View>
                            <Text style={[styles.vehicleText, { color: colors.textMuted }]}>
                                {vehicles.length > 0 ? 'Select Vehicle (Optional)' : 'Add Vehicle'}
                            </Text>
                            <MaterialCommunityIcons name="chevron-down" size={20} color={colors.textMuted} />
                        </TouchableOpacity>
                    )}
                </View>

                {/* Bottom Controls */}
                <View style={styles.previewControls}>
                    <TouchableOpacity
                        style={styles.retakeButton}
                        onPress={() => { setImage(null); setImageBase64(null); }}
                        disabled={uploading}
                        activeOpacity={0.8}
                    >
                        <MaterialCommunityIcons name="camera-retake" size={20} color={colors.text} />
                        <Text style={styles.retakeText}>Retake</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.analyzeButton, uploading && styles.buttonDisabled]}
                        onPress={uploadImage}
                        disabled={uploading}
                        activeOpacity={0.8}
                    >
                        <LinearGradient
                            colors={gradients.primary}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.analyzeGradient}
                        >
                            {uploading ? (
                                <ActivityIndicator size="small" color="white" />
                            ) : (
                                <MaterialCommunityIcons name="magnify-scan" size={22} color="white" />
                            )}
                            <Text style={styles.analyzeText}>
                                {uploading ? 'Analyzing...' : 'Analyze Damage'}
                            </Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>

                {/* Vehicle Selection Modal */}
                <Modal
                    visible={showVehicleSelector}
                    animationType="slide"
                    transparent={true}
                    onRequestClose={() => setShowVehicleSelector(false)}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHandle} />
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Select Vehicle</Text>
                                <TouchableOpacity
                                    style={styles.modalClose}
                                    onPress={() => setShowVehicleSelector(false)}
                                >
                                    <MaterialCommunityIcons name="close" size={22} color={colors.text} />
                                </TouchableOpacity>
                            </View>

                            <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
                                <TouchableOpacity
                                    style={[styles.vehicleOption, !selectedVehicleId && styles.vehicleOptionSelected]}
                                    onPress={() => {
                                        setSelectedVehicleId(null);
                                        setShowVehicleSelector(false);
                                    }}
                                >
                                    <View style={styles.vehicleOptionIcon}>
                                        <MaterialCommunityIcons name="close-circle-outline" size={22} color={colors.textMuted} />
                                    </View>
                                    <Text style={styles.vehicleOptionText}>No vehicle selected</Text>
                                    {!selectedVehicleId && (
                                        <MaterialCommunityIcons name="check-circle" size={22} color={colors.primary} />
                                    )}
                                </TouchableOpacity>

                                {vehicles.map((vehicle) => (
                                    <TouchableOpacity
                                        key={vehicle.id}
                                        style={[styles.vehicleOption, selectedVehicleId === vehicle.id && styles.vehicleOptionSelected]}
                                        onPress={() => {
                                            setSelectedVehicleId(vehicle.id);
                                            setShowVehicleSelector(false);
                                        }}
                                    >
                                        <View style={[styles.vehicleOptionIcon, { backgroundColor: colors.primary + '20' }]}>
                                            <MaterialCommunityIcons name="car" size={20} color={colors.primary} />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.vehicleOptionText}>
                                                {vehicle.year} {vehicle.make} {vehicle.model}
                                            </Text>
                                            {vehicle.license_plate && (
                                                <Text style={styles.vehicleOptionPlate}>{vehicle.license_plate}</Text>
                                            )}
                                        </View>
                                        {selectedVehicleId === vehicle.id && (
                                            <MaterialCommunityIcons name="check-circle" size={22} color={colors.primary} />
                                        )}
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>

                            <TouchableOpacity
                                style={styles.addVehicleBtn}
                                onPress={() => {
                                    setShowVehicleSelector(false);
                                    router.push('/(app)/vehicles/add');
                                }}
                                activeOpacity={0.8}
                            >
                                <MaterialCommunityIcons name="plus" size={20} color={colors.primary} />
                                <Text style={styles.addVehicleText}>Add New Vehicle</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>
            </View>
        );
    }

    // Camera view
    return (
        <View style={styles.container}>
            <CameraView style={styles.camera} facing={cameraType as any} ref={cameraRef} />
            <SafeAreaView style={styles.cameraUi} edges={['top', 'bottom']}>

                {/* Top Bar */}
                <View style={styles.topBar}>
                    <TouchableOpacity
                        style={styles.topBarBtn}
                        onPress={() => router.back()}
                        activeOpacity={0.7}
                    >
                        <MaterialCommunityIcons name="close" size={24} color="white" />
                    </TouchableOpacity>
                    <View style={styles.topBarCenter}>
                        <View style={styles.instructionBadge}>
                            <MaterialCommunityIcons name="target" size={16} color={colors.primary} />
                            <Text style={styles.instructionText}>
                                Position damage in frame
                            </Text>
                        </View>
                    </View>
                    <TouchableOpacity
                        style={styles.topBarBtn}
                        onPress={() => setCameraType(current => (current === 'back' ? 'front' : 'back'))}
                        activeOpacity={0.7}
                    >
                        <MaterialCommunityIcons name="camera-flip" size={24} color="white" />
                    </TouchableOpacity>
                </View>

                {/* Guidance Frame */}
                <View style={styles.guidanceFrame}>
                    <View style={[styles.corner, styles.cornerTL]} />
                    <View style={[styles.corner, styles.cornerTR]} />
                    <View style={[styles.corner, styles.cornerBL]} />
                    <View style={[styles.corner, styles.cornerBR]} />
                </View>

                {/* Bottom Bar */}
                <View style={styles.bottomBar}>
                    <TouchableOpacity
                        style={styles.galleryBtn}
                        onPress={pickImage}
                        activeOpacity={0.7}
                    >
                        <MaterialCommunityIcons name="image-multiple" size={26} color="white" />
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={takePicture}
                        style={styles.captureOuter}
                        activeOpacity={0.85}
                    >
                        <View style={styles.captureInner} />
                    </TouchableOpacity>

                    <View style={{ width: 50 }} />
                </View>

            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'black',
    },
    permissionContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
    },
    permissionBox: {
        alignItems: 'center',
        maxWidth: 300,
    },
    permissionIcon: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    permissionTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: colors.text,
        marginBottom: spacing.sm,
        textAlign: 'center',
    },
    permissionText: {
        fontSize: 14,
        color: colors.textMuted,
        textAlign: 'center',
        marginBottom: spacing.xl,
        lineHeight: 22,
    },
    permissionButton: {
        borderRadius: radius.md,
        overflow: 'hidden',
        ...shadows.md,
    },
    permissionButtonGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        gap: spacing.sm,
    },
    permissionButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
    camera: {
        flex: 1,
    },
    cameraUi: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'space-between',
    },
    topBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: spacing.md,
        paddingTop: spacing.lg,
    },
    topBarBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    topBarCenter: {
        flex: 1,
        alignItems: 'center',
    },
    instructionBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.full,
        gap: spacing.xs,
    },
    instructionText: {
        color: 'white',
        fontSize: 14,
        fontWeight: '500',
    },
    guidanceFrame: {
        flex: 1,
        margin: 40,
        position: 'relative',
    },
    corner: {
        position: 'absolute',
        width: 50,
        height: 50,
    },
    cornerTL: {
        top: 0,
        left: 0,
        borderTopWidth: 3,
        borderLeftWidth: 3,
        borderColor: colors.primary,
        borderTopLeftRadius: radius.md,
    },
    cornerTR: {
        top: 0,
        right: 0,
        borderTopWidth: 3,
        borderRightWidth: 3,
        borderColor: colors.primary,
        borderTopRightRadius: radius.md,
    },
    cornerBL: {
        bottom: 0,
        left: 0,
        borderBottomWidth: 3,
        borderLeftWidth: 3,
        borderColor: colors.primary,
        borderBottomLeftRadius: radius.md,
    },
    cornerBR: {
        bottom: 0,
        right: 0,
        borderBottomWidth: 3,
        borderRightWidth: 3,
        borderColor: colors.primary,
        borderBottomRightRadius: radius.md,
    },
    bottomBar: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        paddingBottom: 50,
        paddingTop: spacing.lg,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    galleryBtn: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    captureOuter: {
        width: 80,
        height: 80,
        borderRadius: 40,
        borderWidth: 4,
        borderColor: 'white',
        justifyContent: 'center',
        alignItems: 'center',
        ...shadows.lg,
    },
    captureInner: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: 'white',
    },
    preview: {
        flex: 1,
        resizeMode: 'contain',
    },
    topOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 150,
    },
    vehicleOverlay: {
        position: 'absolute',
        top: 50,
        left: spacing.lg,
        right: spacing.lg,
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.md,
        ...shadows.lg,
    },
    vehicleLabel: {
        color: colors.textMuted,
        fontSize: 12,
        marginBottom: spacing.sm,
    },
    vehicleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        padding: spacing.sm,
        borderRadius: radius.md,
    },
    vehicleIconBg: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.primary + '20',
        justifyContent: 'center',
        alignItems: 'center',
    },
    vehicleText: {
        flex: 1,
        color: colors.text,
        fontSize: 14,
        fontWeight: '500',
        marginLeft: spacing.sm,
    },
    previewControls: {
        flexDirection: 'row',
        padding: spacing.lg,
        paddingBottom: 50,
        backgroundColor: colors.surface,
        gap: spacing.md,
    },
    retakeButton: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: spacing.md,
        backgroundColor: colors.background,
        borderRadius: radius.md,
        gap: spacing.sm,
    },
    retakeText: {
        color: colors.text,
        fontSize: 15,
        fontWeight: '600',
    },
    analyzeButton: {
        flex: 2,
        borderRadius: radius.md,
        overflow: 'hidden',
        ...shadows.md,
    },
    buttonDisabled: {
        opacity: 0.7,
    },
    analyzeGradient: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: spacing.md,
        gap: spacing.sm,
    },
    analyzeText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.surface,
        borderTopLeftRadius: radius.xl,
        borderTopRightRadius: radius.xl,
        padding: spacing.lg,
        paddingBottom: 50,
    },
    modalHandle: {
        width: 36,
        height: 4,
        backgroundColor: colors.border,
        borderRadius: 2,
        alignSelf: 'center',
        marginBottom: spacing.lg,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.text,
    },
    modalClose: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    vehicleOption: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        borderRadius: radius.md,
        marginBottom: spacing.sm,
        backgroundColor: colors.background,
    },
    vehicleOptionSelected: {
        backgroundColor: colors.primary + '15',
        borderWidth: 1,
        borderColor: colors.primary + '30',
    },
    vehicleOptionIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    vehicleOptionText: {
        flex: 1,
        color: colors.text,
        fontSize: 15,
        fontWeight: '500',
    },
    vehicleOptionPlate: {
        color: colors.textMuted,
        fontSize: 12,
        marginTop: 2,
    },
    addVehicleBtn: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: spacing.md,
        marginTop: spacing.md,
        borderWidth: 1.5,
        borderColor: colors.primary,
        borderRadius: radius.md,
        borderStyle: 'dashed',
        gap: spacing.sm,
    },
    addVehicleText: {
        color: colors.primary,
        fontSize: 15,
        fontWeight: '600',
    },
});
