import { supabase } from '../lib/supabase';
import { getRegionalPricing, calculateTotalEstimate } from './pricing';
import { getVehicleById } from './vehicles';
import * as FileSystem from 'expo-file-system/legacy';

// Luxury / super-luxury makes for pricing category
const LUXURY_MAKES = [
    'BMW', 'Mercedes-Benz', 'Audi', 'Lexus', 'Porsche', 'Jaguar', 'Land Rover',
    'Infiniti', 'Cadillac', 'Lincoln', 'Genesis', 'Volvo', 'Acura',
    'Ferrari', 'Lamborghini', 'Rolls-Royce', 'Bentley', 'Maserati', 'Aston Martin', 'McLaren',
];

export interface AnalysisResult {
    success: boolean;
    totalCost?: number;
    partsCost?: number;
    laborCost?: number;
    detections?: any[];
    error?: any;
}

/** Get image as base64 — handles local files and remote URLs */
async function getImageBase64(imageUrl: string): Promise<{ base64: string; mimeType: string }> {
    let base64: string;
    let mimeType = 'image/jpeg';

    if (imageUrl.includes('.png')) mimeType = 'image/png';
    else if (imageUrl.includes('.webp')) mimeType = 'image/webp';

    if (imageUrl.startsWith('file://') || imageUrl.startsWith('/') || imageUrl.startsWith('content://')) {
        base64 = await FileSystem.readAsStringAsync(imageUrl, { encoding: FileSystem.EncodingType.Base64 });
    } else {
        // Remote URL — download, read as base64, clean up
        const tempPath = FileSystem.cacheDirectory + `temp_analysis_${Date.now()}.jpg`;
        const download = await FileSystem.downloadAsync(imageUrl, tempPath);
        base64 = await FileSystem.readAsStringAsync(download.uri, { encoding: FileSystem.EncodingType.Base64 });
        try { await FileSystem.deleteAsync(download.uri, { idempotent: true }); } catch { }
    }

    return { base64, mimeType };
}

/** Call the Supabase Edge Function for AI damage analysis (with retry) */
async function callDamageAnalysis(
    imageBase64: string,
    mimeType: string,
    vehicleInfo?: string,
): Promise<any> {
    const MAX_RETRIES = 2;
    const BASE_DELAY_MS = 10_000;

    // Get the current session token for auth
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not authenticated. Please log in again.');

    // Build the edge function URL from the Supabase URL
    const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
    const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
    const functionUrl = `${supabaseUrl}/functions/v1/analyze-damage`;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        console.log(`[CarIQ] Calling AI edge function (attempt ${attempt + 1})...`);
        console.log(`[CarIQ] Function URL: ${functionUrl}`);

        try {
            const response = await fetch(functionUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`,
                    'apikey': anonKey,
                },
                body: JSON.stringify({ imageBase64, mimeType, vehicleInfo }),
            });

            const responseText = await response.text();
            console.log(`[CarIQ] Edge function response status: ${response.status}`);
            console.log(`[CarIQ] Edge function response: ${responseText.substring(0, 500)}`);

            if (!response.ok) {
                const isRateLimit = response.status === 429;
                if (isRateLimit && attempt < MAX_RETRIES) {
                    const delay = BASE_DELAY_MS * Math.pow(2, attempt);
                    console.log(`[CarIQ] Rate limited. Retrying in ${delay / 1000}s...`);
                    await new Promise(resolve => setTimeout(resolve, delay));
                    continue;
                }
                throw new Error(`Edge function error (${response.status}): ${responseText.substring(0, 200)}`);
            }

            const data = JSON.parse(responseText);

            if (!data.success) {
                const errorMsg = data.error || 'Unknown AI error';
                if (errorMsg.includes('rate limit') && attempt < MAX_RETRIES) {
                    const delay = BASE_DELAY_MS * Math.pow(2, attempt);
                    console.log(`[CarIQ] Rate limited. Retrying in ${delay / 1000}s...`);
                    await new Promise(resolve => setTimeout(resolve, delay));
                    continue;
                }
                throw new Error(errorMsg);
            }

            return data;
        } catch (fetchError: any) {
            if (attempt >= MAX_RETRIES) throw fetchError;
            console.log(`[CarIQ] Fetch error: ${fetchError.message}. Retrying...`);
            const delay = BASE_DELAY_MS * Math.pow(2, attempt);
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }

    throw new Error('AI analysis failed after all retries.');
}

export async function analyzeDamage(
    assessmentId: string,
    imageUrl: string,
    vehicleId?: string
): Promise<AnalysisResult> {
    try {
        console.log(`[CarIQ] Starting AI damage analysis for assessment: ${assessmentId}`);

        // Get vehicle info for better analysis
        let vehicleMake: string | undefined;
        let vehicleModel: string | undefined;
        let vehicleYear: number | undefined;
        let vehicleInfo: string | undefined;
        if (vehicleId) {
            const vehicle = await getVehicleById(vehicleId);
            if (vehicle) {
                vehicleMake = vehicle.make;
                vehicleModel = vehicle.model;
                vehicleYear = vehicle.year;
                vehicleInfo = `The vehicle is a ${vehicleYear || ''} ${vehicleMake} ${vehicleModel || ''}`.trim() + '.';
            }
        }

        // Get regional pricing
        const regionalPricing = await getRegionalPricing();

        // 1. Get image as base64
        console.log('[CarIQ] Preparing image for AI analysis...');
        const { base64, mimeType } = await getImageBase64(imageUrl);

        // 2. Call the Supabase Edge Function
        console.log('[CarIQ] Calling AI damage detection via edge function...');
        const aiResult = await callDamageAnalysis(base64, mimeType, vehicleInfo);

        console.log('[CarIQ] AI Response:', JSON.stringify(aiResult, null, 2));

        // 3. Handle no-damage case
        if (!aiResult.is_car_damage) {
            await supabase
                .from('assessments')
                .update({
                    status: 'completed',
                    total_estimated_cost: 0,
                    parts_cost: 0,
                    labor_cost: 0,
                    ai_response: aiResult,
                    location_multiplier: regionalPricing.labor_rate_multiplier,
                    region_code: regionalPricing.region_code,
                    updated_at: new Date().toISOString(),
                })
                .eq('id', assessmentId);

            return { success: true, totalCost: 0, partsCost: 0, laborCost: 0, detections: [] };
        }

        // 4. Process detections with pricing
        const detections = aiResult.detections || [];
        const costEstimate = calculateTotalEstimate(
            detections.map((d: any) => ({ label: d.label, confidence: d.confidence })),
            regionalPricing,
            vehicleMake,
        );

        const damageItems = detections.map((d: any, i: number) => ({
            assessment_id: assessmentId,
            part_name: d.label,
            confidence_score: d.confidence,
            estimated_cost: costEstimate.itemizedCosts[i]?.totalCost ?? 0,
            parts_cost: costEstimate.itemizedCosts[i]?.partsCost ?? 0,
            labor_cost: costEstimate.itemizedCosts[i]?.laborCost ?? 0,
            damage_type: d.damage_type || 'structural',
            severity: d.severity || (d.confidence > 0.8 ? 'severe' : d.confidence > 0.5 ? 'moderate' : 'minor'),
        }));

        const { totalCost, partsCost, laborCost } = costEstimate;

        // 5. Execute DB updates concurrently to prevent UI race condition
        const updateAssessmentPromise = supabase
            .from('assessments')
            .update({
                status: 'completed',
                total_estimated_cost: totalCost,
                parts_cost: partsCost,
                labor_cost: laborCost,
                ai_response: aiResult,
                location_multiplier: regionalPricing.labor_rate_multiplier,
                region_code: regionalPricing.region_code,
                updated_at: new Date().toISOString(),
            })
            .eq('id', assessmentId);

        const insertItemsPromise = damageItems.length > 0
            ? supabase.from('damage_items').insert(damageItems)
            : Promise.resolve({ error: null });

        const [updateRes, itemsRes] = await Promise.all([
            updateAssessmentPromise,
            insertItemsPromise
        ]);

        if (updateRes.error) throw updateRes.error;
        if (itemsRes.error) throw itemsRes.error;

        console.log(`[CarIQ] Analysis complete. ${damageItems.length} damages found. Total: ₹${totalCost}`);

        return { success: true, totalCost, partsCost, laborCost, detections: damageItems };
    } catch (error: any) {
        console.error(`[CarIQ] Analysis failed:`, error?.message || error);

        await supabase
            .from('assessments')
            .update({ status: 'failed', updated_at: new Date().toISOString() })
            .eq('id', assessmentId);

        return { success: false, error: error?.message || 'Analysis failed' };
    }
}
