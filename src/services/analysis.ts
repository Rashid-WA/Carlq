import { supabase } from '../lib/supabase';
import { getRegionalPricing, calculateTotalEstimate } from './pricing';
import { getVehicleById } from './vehicles';

// Production API URL
// Replace this with your deployed Hugging Face Space URL
// Example: 'https://username-cariq-damage-detection.hf.space/detect'
const AI_SERVICE_URL = process.env.EXPO_PUBLIC_AI_SERVICE_URL || 'https://[YOUR-HF-SPACE-URL].hf.space/detect';

// Optional API key — set EXPO_PUBLIC_AI_API_KEY in your .env to match CARIQ_API_KEY on the HF Space
const AI_API_KEY = process.env.EXPO_PUBLIC_AI_API_KEY || '';

// HF Spaces can cold-start in 30–90 s — abort if no response within this window
const AI_FETCH_TIMEOUT_MS = 90_000;

// Luxury / super-luxury makes billed at the 'luxury' tier in the Python service
const LUXURY_MAKES = [
    'BMW', 'Mercedes-Benz', 'Audi', 'Lexus', 'Porsche', 'Jaguar', 'Land Rover',
    'Infiniti', 'Cadillac', 'Lincoln', 'Genesis', 'Volvo', 'Acura',
    'Ferrari', 'Lamborghini', 'Rolls-Royce', 'Bentley', 'Maserati', 'Aston Martin', 'McLaren',
];

/** Map a vehicle make to the Python service's vehicle_category field. */
function getVehicleCategory(make: string | undefined): 'economy' | 'standard' | 'luxury' {
    if (!make) return 'standard';
    return LUXURY_MAKES.includes(make) ? 'luxury' : 'standard';
}

export interface AnalysisResult {
    success: boolean;
    totalCost?: number;
    partsCost?: number;
    laborCost?: number;
    detections?: any[];
    error?: any;
}

export async function analyzeDamage(
    assessmentId: string,
    imageUrl: string,
    vehicleId?: string
): Promise<AnalysisResult> {
    try {
        console.log(`Analyzing image: ${imageUrl}`);

        // Get vehicle info if provided
        let vehicleMake: string | undefined;
        if (vehicleId) {
            const vehicle = await getVehicleById(vehicleId);
            if (vehicle) vehicleMake = vehicle.make;
        }

        // Get regional pricing based on user's location
        const regionalPricing = await getRegionalPricing();

        // 1. Fetch the image as a blob
        const imageResponse = await fetch(imageUrl);
        const imageBlob = await imageResponse.blob();

        let totalCost = 0;
        let partsCost = 0;
        let laborCost = 0;
        let damageItems: any[] = [];

        // 2. Run detection — mock path when URL is not yet configured
        if (AI_SERVICE_URL.includes('[YOUR-HF-SPACE-URL]')) {
            console.warn('AI Service URL not configured. Using fallback mock.');
            await new Promise(resolve => setTimeout(resolve, 2000));
            const mockDetections = [
                { label: 'bumper_dent', confidence: 0.95 },
                { label: 'headlight_crack', confidence: 0.88 },
                { label: 'fender_damage', confidence: 0.76 },
            ];

            const costEstimate = calculateTotalEstimate(mockDetections, regionalPricing, vehicleMake);
            damageItems = costEstimate.itemizedCosts.map((item) => ({
                assessment_id: assessmentId,
                part_name: item.label,
                confidence_score: item.confidence,
                estimated_cost: item.totalCost,
                parts_cost: item.partsCost,
                labor_cost: item.laborCost,
                damage_type: 'structural',
                severity: item.confidence > 0.8 ? 'severe' : item.confidence > 0.5 ? 'moderate' : 'minor',
            }));

            totalCost = costEstimate.totalCost;
            partsCost = costEstimate.partsCost;
            laborCost = costEstimate.laborCost;

        } else {
            // 3. Real API call — send region + vehicle_category so the service prices correctly
            const formData = new FormData();
            formData.append('file', imageBlob, 'damage.jpg');
            formData.append('region', regionalPricing.region_code === 'DEFAULT' ? 'DEFAULT' : regionalPricing.region_code);
            formData.append('vehicle_category', getVehicleCategory(vehicleMake));

            // Abort if the HF Space doesn't respond in time
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), AI_FETCH_TIMEOUT_MS);

            let response: Response;
            try {
                response = await fetch(AI_SERVICE_URL, {
                    method: 'POST',
                    body: formData,
                    signal: controller.signal,
                    headers: AI_API_KEY ? { 'X-Api-Key': AI_API_KEY } : {},
                });
            } finally {
                clearTimeout(timeoutId);
            }

            if (!response.ok) {
                throw new Error(`AI Service Error: ${response.status} ${response.statusText}`);
            }

            const result = await response.json();

            if (!result.success && result.error) {
                throw new Error(result.error);
            }

            // Use the API's pre-calculated costs and rich detection data directly —
            // no need for a second client-side pricing pass.
            damageItems = result.detections.map((d: any) => ({
                assessment_id: assessmentId,
                part_name: d.label,
                confidence_score: d.confidence,
                estimated_cost: d.cost?.total ?? 0,
                parts_cost: d.cost?.parts ?? 0,
                labor_cost: d.cost?.labor ?? 0,
                damage_type: d.damage_type ?? 'structural',
                severity: d.severity ?? (d.confidence > 0.8 ? 'severe' : d.confidence > 0.5 ? 'moderate' : 'minor'),
            }));

            totalCost = result.summary?.total_estimated_cost
                ?? damageItems.reduce((s: number, i: any) => s + i.estimated_cost, 0);
            partsCost = result.summary?.total_parts_cost
                ?? damageItems.reduce((s: number, i: any) => s + i.parts_cost, 0);
            laborCost = result.summary?.total_labor_cost
                ?? damageItems.reduce((s: number, i: any) => s + i.labor_cost, 0);
        }

        // 4. Insert damage items to Supabase
        if (damageItems.length > 0) {
            const { error: itemsError } = await supabase
                .from('damage_items')
                .insert(damageItems);
            if (itemsError) throw itemsError;
        }

        // 5. Update assessment status and costs
        const { error: updateError } = await supabase
            .from('assessments')
            .update({
                status: 'completed',
                total_estimated_cost: totalCost,
                parts_cost: partsCost,
                labor_cost: laborCost,
                location_multiplier: regionalPricing.labor_rate_multiplier,
                region_code: regionalPricing.region_code,
                updated_at: new Date().toISOString(),
            })
            .eq('id', assessmentId);

        if (updateError) throw updateError;

        return {
            success: true,
            totalCost,
            partsCost,
            laborCost,
            detections: damageItems,
        };

    } catch (error: any) {
        const isTimeout = error?.name === 'AbortError';
        console.error(isTimeout ? 'AI service timed out' : 'Analysis failed:', error);

        await supabase
            .from('assessments')
            .update({ status: 'failed', updated_at: new Date().toISOString() })
            .eq('id', assessmentId);

        return {
            success: false,
            error: isTimeout ? 'AI service timed out. Please try again.' : error,
        };
    }
}
