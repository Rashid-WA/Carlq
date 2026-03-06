import { supabase } from '../lib/supabase';
import { RegionalPricing, PartPrice } from '../types';
import * as Location from 'expo-location';

// Default pricing data by Indian region
const REGIONAL_PRICING: Record<string, RegionalPricing> = {
    // Metro Cities (Tier 1)
    'MH': { region_code: 'MH', region_name: 'Maharashtra', labor_rate_multiplier: 1.5, parts_markup_multiplier: 1.25, base_labor_rate: 1000 },
    'DL': { region_code: 'DL', region_name: 'Delhi', labor_rate_multiplier: 1.4, parts_markup_multiplier: 1.2, base_labor_rate: 900 },
    'KA': { region_code: 'KA', region_name: 'Karnataka', labor_rate_multiplier: 1.45, parts_markup_multiplier: 1.22, base_labor_rate: 950 },
    'TN': { region_code: 'TN', region_name: 'Tamil Nadu', labor_rate_multiplier: 1.35, parts_markup_multiplier: 1.15, base_labor_rate: 850 },
    'TS': { region_code: 'TS', region_name: 'Telangana', labor_rate_multiplier: 1.3, parts_markup_multiplier: 1.15, base_labor_rate: 800 },
    'WB': { region_code: 'WB', region_name: 'West Bengal', labor_rate_multiplier: 1.25, parts_markup_multiplier: 1.1, base_labor_rate: 750 },
    'GJ': { region_code: 'GJ', region_name: 'Gujarat', labor_rate_multiplier: 1.2, parts_markup_multiplier: 1.1, base_labor_rate: 700 },

    // Tier 2 & Rest of India
    'UP': { region_code: 'UP', region_name: 'Uttar Pradesh', labor_rate_multiplier: 1.0, parts_markup_multiplier: 1.0, base_labor_rate: 500 },
    'RJ': { region_code: 'RJ', region_name: 'Rajasthan', labor_rate_multiplier: 1.1, parts_markup_multiplier: 1.05, base_labor_rate: 600 },
    'MP': { region_code: 'MP', region_name: 'Madhya Pradesh', labor_rate_multiplier: 1.05, parts_markup_multiplier: 1.05, base_labor_rate: 550 },
    'PB': { region_code: 'PB', region_name: 'Punjab', labor_rate_multiplier: 1.15, parts_markup_multiplier: 1.1, base_labor_rate: 650 },
    'HR': { region_code: 'HR', region_name: 'Haryana', labor_rate_multiplier: 1.2, parts_markup_multiplier: 1.1, base_labor_rate: 700 },
    'KL': { region_code: 'KL', region_name: 'Kerala', labor_rate_multiplier: 1.3, parts_markup_multiplier: 1.15, base_labor_rate: 800 },
    'BR': { region_code: 'BR', region_name: 'Bihar', labor_rate_multiplier: 0.9, parts_markup_multiplier: 1.0, base_labor_rate: 450 },

    // Default
    'DEFAULT': { region_code: 'DEFAULT', region_name: 'National Average', labor_rate_multiplier: 1.0, parts_markup_multiplier: 1.0, base_labor_rate: 600 },
};

// Base part prices by damage type (in INR)
const BASE_DAMAGE_COSTS: Record<string, { parts: number; labor_hours: number }> = {
    'bumper_dent': { parts: 1500, labor_hours: 3 },
    'bumper_crack': { parts: 4000, labor_hours: 4 },
    'bumper_scratch': { parts: 0, labor_hours: 2 },
    'fender_dent': { parts: 1200, labor_hours: 2.5 },
    'fender_damage': { parts: 3500, labor_hours: 4 },
    'door_dent': { parts: 1000, labor_hours: 2 },
    'door_damage': { parts: 4500, labor_hours: 5 },
    'hood_dent': { parts: 2000, labor_hours: 3 },
    'hood_damage': { parts: 5500, labor_hours: 5 },
    'trunk_dent': { parts: 1500, labor_hours: 2.5 },
    'trunk_damage': { parts: 4500, labor_hours: 4 },
    'headlight_crack': { parts: 3500, labor_hours: 1 },
    'headlight_broken': { parts: 8000, labor_hours: 1.5 },
    'taillight_crack': { parts: 2000, labor_hours: 0.5 },
    'taillight_broken': { parts: 4000, labor_hours: 1 },
    'mirror_damage': { parts: 2500, labor_hours: 1 },
    'windshield_crack': { parts: 6000, labor_hours: 2 },
    'windshield_shatter': { parts: 12000, labor_hours: 2.5 },
    'window_crack': { parts: 3000, labor_hours: 1.5 },
    'window_shatter': { parts: 5000, labor_hours: 2 },
    'tire_flat': { parts: 4000, labor_hours: 0.5 },
    'wheel_damage': { parts: 8000, labor_hours: 1 },
    'grille_damage': { parts: 3000, labor_hours: 1.5 },
    'scratch': { parts: 0, labor_hours: 1.5 },
    'dent': { parts: 0, labor_hours: 2 },
    'crack': { parts: 800, labor_hours: 2 },
    'glass_shatter': { parts: 4500, labor_hours: 2 },
    'lamp_broken': { parts: 3500, labor_hours: 1 },
    'damage': { parts: 2500, labor_hours: 3 },
    'unknown': { parts: 1500, labor_hours: 2 },
};

// Vehicle category multipliers (luxury cars cost more)
const VEHICLE_CATEGORY_MULTIPLIERS: Record<string, number> = {
    'luxury': 2.0,
    'premium': 1.5,
    'standard': 1.0,
    'economy': 0.85,
};

const LUXURY_MAKES = ['BMW', 'Mercedes-Benz', 'Audi', 'Lexus', 'Porsche', 'Jaguar', 'Land Rover', 'Volvo', 'Mini'];
const SUPER_LUXURY_MAKES = ['Ferrari', 'Lamborghini', 'Rolls-Royce', 'Bentley', 'Maserati', 'Aston Martin'];

export function getVehicleCategoryMultiplier(make: string): number {
    if (SUPER_LUXURY_MAKES.includes(make)) return 3.0;
    if (LUXURY_MAKES.includes(make)) return VEHICLE_CATEGORY_MULTIPLIERS.luxury;
    return VEHICLE_CATEGORY_MULTIPLIERS.standard;
}

export async function getRegionalPricing(stateCode?: string): Promise<RegionalPricing> {
    // If state code provided, use it
    if (stateCode && REGIONAL_PRICING[stateCode.toUpperCase()]) {
        return REGIONAL_PRICING[stateCode.toUpperCase()];
    }

    // Try to get from user's location
    try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
            // Use a race condition with 5 seconds timeout to prevent indefinite hanging
            const location = await Promise.race([
                Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
                new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000))
            ]);

            if (location) {
                const [address] = await Location.reverseGeocodeAsync({
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude,
                });

                if (address?.region) {
                    // Try to match state abbreviation
                    const stateAbbr = getStateAbbreviation(address.region);
                    if (stateAbbr && REGIONAL_PRICING[stateAbbr]) {
                        return REGIONAL_PRICING[stateAbbr];
                    }
                }
            }
        }
    } catch (error) {
        console.error('Error getting location for pricing:', error);
    }

    return REGIONAL_PRICING.DEFAULT;
}

export function calculateDamageCost(
    damageType: string,
    regionalPricing: RegionalPricing,
    vehicleMake?: string
): { totalCost: number; partsCost: number; laborCost: number; laborHours: number } {
    // Find base cost for damage type
    const normalizedType = damageType.toLowerCase().replace(/\s+/g, '_');
    let baseCost = BASE_DAMAGE_COSTS[normalizedType];

    // Fallback to generic damage if not found
    if (!baseCost) {
        for (const [key, value] of Object.entries(BASE_DAMAGE_COSTS)) {
            if (normalizedType.includes(key) || key.includes(normalizedType)) {
                baseCost = value;
                break;
            }
        }
    }

    if (!baseCost) {
        baseCost = BASE_DAMAGE_COSTS.unknown;
    }

    // Calculate costs
    const vehicleMultiplier = vehicleMake ? getVehicleCategoryMultiplier(vehicleMake) : 1.0;
    const laborRate = regionalPricing.base_labor_rate * regionalPricing.labor_rate_multiplier;

    const partsCost = Math.round(baseCost.parts * regionalPricing.parts_markup_multiplier * vehicleMultiplier);
    const laborCost = Math.round(baseCost.labor_hours * laborRate * vehicleMultiplier);
    const totalCost = partsCost + laborCost;

    return {
        totalCost,
        partsCost,
        laborCost,
        laborHours: baseCost.labor_hours,
    };
}

export function calculateTotalEstimate(
    damageItems: Array<{ label: string; confidence: number }>,
    regionalPricing: RegionalPricing,
    vehicleMake?: string
): {
    totalCost: number;
    partsCost: number;
    laborCost: number;
    laborHours: number;
    itemizedCosts: Array<{
        label: string;
        confidence: number;
        partsCost: number;
        laborCost: number;
        totalCost: number;
    }>;
} {
    let totalParts = 0;
    let totalLabor = 0;
    let totalHours = 0;
    const itemizedCosts: Array<any> = [];

    for (const item of damageItems) {
        const costs = calculateDamageCost(item.label, regionalPricing, vehicleMake);

        // Scale by confidence (lower confidence = lower estimate)
        const confidenceScale = 0.5 + (item.confidence * 0.5); // 50% - 100%

        const scaledParts = Math.round(costs.partsCost * confidenceScale);
        const scaledLabor = Math.round(costs.laborCost * confidenceScale);

        totalParts += scaledParts;
        totalLabor += scaledLabor;
        totalHours += costs.laborHours;

        itemizedCosts.push({
            label: item.label,
            confidence: item.confidence,
            partsCost: scaledParts,
            laborCost: scaledLabor,
            totalCost: scaledParts + scaledLabor,
        });
    }

    return {
        totalCost: totalParts + totalLabor,
        partsCost: totalParts,
        laborCost: totalLabor,
        laborHours: totalHours,
        itemizedCosts,
    };
}

// Indian State name to abbreviation mapping
function getStateAbbreviation(stateName: string): string | null {
    const states: Record<string, string> = {
        'andhra pradesh': 'AP', 'arunachal pradesh': 'AR', 'assam': 'AS', 'bihar': 'BR', 'chhattisgarh': 'CG',
        'goa': 'GA', 'gujarat': 'GJ', 'haryana': 'HR', 'himachal pradesh': 'HP', 'jharkhand': 'JH',
        'karnataka': 'KA', 'kerala': 'KL', 'madhya pradesh': 'MP', 'maharashtra': 'MH', 'manipur': 'MN',
        'meghalaya': 'ML', 'mizoram': 'MZ', 'nagaland': 'NL', 'odisha': 'OR', 'punjab': 'PB',
        'rajasthan': 'RJ', 'sikkim': 'SK', 'tamil nadu': 'TN', 'telangana': 'TS', 'tripura': 'TR',
        'uttar pradesh': 'UP', 'uttarakhand': 'UK', 'west bengal': 'WB',
        'andaman and nicobar islands': 'AN', 'chandigarh': 'CH', 'dadra and nagar haveli': 'DN',
        'daman and diu': 'DD', 'delhi': 'DL', 'lakshadweep': 'LD', 'puducherry': 'PY', 'jammu and kashmir': 'JK',
        'ladakh': 'LA'
    };

    const normalized = stateName.toLowerCase().trim();

    // Check if already abbreviation
    if (normalized.length === 2) {
        return normalized.toUpperCase();
    }

    return states[normalized] || null;
}

// Save user's preferred location for pricing
export async function saveUserPricingLocation(stateCode: string): Promise<boolean> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const { error } = await supabase
        .from('user_profiles')
        .upsert({
            user_id: user.id,
            pricing_state: stateCode.toUpperCase(),
            updated_at: new Date().toISOString(),
        });

    return !error;
}

// Get user's saved pricing location
export async function getUserPricingLocation(): Promise<string | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
        .from('user_profiles')
        .select('pricing_state')
        .eq('user_id', user.id)
        .single();

    if (error || !data) return null;
    return data.pricing_state;
}
