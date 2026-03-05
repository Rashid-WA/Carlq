import { supabase } from '../lib/supabase';
import { RegionalPricing, PartPrice } from '../types';
import * as Location from 'expo-location';

// Default pricing data by US region
const REGIONAL_PRICING: Record<string, RegionalPricing> = {
    // Northeast
    'NY': { region_code: 'NY', region_name: 'New York', labor_rate_multiplier: 1.45, parts_markup_multiplier: 1.3, base_labor_rate: 125 },
    'NJ': { region_code: 'NJ', region_name: 'New Jersey', labor_rate_multiplier: 1.35, parts_markup_multiplier: 1.25, base_labor_rate: 115 },
    'MA': { region_code: 'MA', region_name: 'Massachusetts', labor_rate_multiplier: 1.4, parts_markup_multiplier: 1.28, base_labor_rate: 120 },
    'CT': { region_code: 'CT', region_name: 'Connecticut', labor_rate_multiplier: 1.38, parts_markup_multiplier: 1.26, base_labor_rate: 118 },
    'PA': { region_code: 'PA', region_name: 'Pennsylvania', labor_rate_multiplier: 1.2, parts_markup_multiplier: 1.18, base_labor_rate: 100 },

    // Southeast
    'FL': { region_code: 'FL', region_name: 'Florida', labor_rate_multiplier: 1.15, parts_markup_multiplier: 1.15, base_labor_rate: 95 },
    'GA': { region_code: 'GA', region_name: 'Georgia', labor_rate_multiplier: 1.1, parts_markup_multiplier: 1.12, base_labor_rate: 90 },
    'NC': { region_code: 'NC', region_name: 'North Carolina', labor_rate_multiplier: 1.08, parts_markup_multiplier: 1.1, base_labor_rate: 88 },
    'SC': { region_code: 'SC', region_name: 'South Carolina', labor_rate_multiplier: 1.05, parts_markup_multiplier: 1.08, base_labor_rate: 85 },
    'VA': { region_code: 'VA', region_name: 'Virginia', labor_rate_multiplier: 1.18, parts_markup_multiplier: 1.15, base_labor_rate: 98 },

    // Midwest
    'IL': { region_code: 'IL', region_name: 'Illinois', labor_rate_multiplier: 1.22, parts_markup_multiplier: 1.18, base_labor_rate: 102 },
    'OH': { region_code: 'OH', region_name: 'Ohio', labor_rate_multiplier: 1.05, parts_markup_multiplier: 1.08, base_labor_rate: 85 },
    'MI': { region_code: 'MI', region_name: 'Michigan', labor_rate_multiplier: 1.12, parts_markup_multiplier: 1.1, base_labor_rate: 92 },
    'IN': { region_code: 'IN', region_name: 'Indiana', labor_rate_multiplier: 1.02, parts_markup_multiplier: 1.05, base_labor_rate: 82 },
    'WI': { region_code: 'WI', region_name: 'Wisconsin', labor_rate_multiplier: 1.08, parts_markup_multiplier: 1.08, base_labor_rate: 88 },

    // Southwest
    'TX': { region_code: 'TX', region_name: 'Texas', labor_rate_multiplier: 1.1, parts_markup_multiplier: 1.1, base_labor_rate: 90 },
    'AZ': { region_code: 'AZ', region_name: 'Arizona', labor_rate_multiplier: 1.12, parts_markup_multiplier: 1.12, base_labor_rate: 92 },
    'NM': { region_code: 'NM', region_name: 'New Mexico', labor_rate_multiplier: 1.0, parts_markup_multiplier: 1.05, base_labor_rate: 80 },
    'NV': { region_code: 'NV', region_name: 'Nevada', labor_rate_multiplier: 1.18, parts_markup_multiplier: 1.15, base_labor_rate: 98 },
    'CO': { region_code: 'CO', region_name: 'Colorado', labor_rate_multiplier: 1.2, parts_markup_multiplier: 1.18, base_labor_rate: 100 },

    // West Coast
    'CA': { region_code: 'CA', region_name: 'California', labor_rate_multiplier: 1.5, parts_markup_multiplier: 1.35, base_labor_rate: 130 },
    'WA': { region_code: 'WA', region_name: 'Washington', labor_rate_multiplier: 1.35, parts_markup_multiplier: 1.25, base_labor_rate: 115 },
    'OR': { region_code: 'OR', region_name: 'Oregon', labor_rate_multiplier: 1.25, parts_markup_multiplier: 1.2, base_labor_rate: 105 },

    // Default
    'DEFAULT': { region_code: 'DEFAULT', region_name: 'National Average', labor_rate_multiplier: 1.0, parts_markup_multiplier: 1.0, base_labor_rate: 85 },
};

// Base part prices by damage type (used when no specific part data available)
const BASE_DAMAGE_COSTS: Record<string, { parts: number; labor_hours: number }> = {
    'bumper_dent': { parts: 350, labor_hours: 3 },
    'bumper_crack': { parts: 450, labor_hours: 4 },
    'bumper_scratch': { parts: 0, labor_hours: 2 },
    'fender_dent': { parts: 200, labor_hours: 2.5 },
    'fender_damage': { parts: 400, labor_hours: 4 },
    'door_dent': { parts: 150, labor_hours: 2 },
    'door_damage': { parts: 500, labor_hours: 5 },
    'hood_dent': { parts: 300, labor_hours: 3 },
    'hood_damage': { parts: 600, labor_hours: 5 },
    'trunk_dent': { parts: 250, labor_hours: 2.5 },
    'trunk_damage': { parts: 500, labor_hours: 4 },
    'headlight_crack': { parts: 250, labor_hours: 1 },
    'headlight_broken': { parts: 400, labor_hours: 1.5 },
    'taillight_crack': { parts: 150, labor_hours: 0.5 },
    'taillight_broken': { parts: 250, labor_hours: 1 },
    'mirror_damage': { parts: 200, labor_hours: 1 },
    'windshield_crack': { parts: 350, labor_hours: 2 },
    'windshield_shatter': { parts: 500, labor_hours: 2.5 },
    'window_crack': { parts: 200, labor_hours: 1.5 },
    'window_shatter': { parts: 300, labor_hours: 2 },
    'tire_flat': { parts: 150, labor_hours: 0.5 },
    'wheel_damage': { parts: 400, labor_hours: 1 },
    'grille_damage': { parts: 250, labor_hours: 1.5 },
    'scratch': { parts: 0, labor_hours: 1.5 },
    'dent': { parts: 0, labor_hours: 2 },
    'crack': { parts: 100, labor_hours: 2 },
    'glass_shatter': { parts: 400, labor_hours: 2 },
    'lamp_broken': { parts: 200, labor_hours: 1 },
    'damage': { parts: 300, labor_hours: 3 },
    'unknown': { parts: 200, labor_hours: 2 },
};

// Vehicle category multipliers (luxury cars cost more)
const VEHICLE_CATEGORY_MULTIPLIERS: Record<string, number> = {
    'luxury': 2.0,
    'premium': 1.5,
    'standard': 1.0,
    'economy': 0.85,
};

const LUXURY_MAKES = ['BMW', 'Mercedes-Benz', 'Audi', 'Lexus', 'Porsche', 'Jaguar', 'Land Rover', 'Infiniti', 'Cadillac', 'Lincoln', 'Genesis', 'Volvo', 'Acura'];
const SUPER_LUXURY_MAKES = ['Ferrari', 'Lamborghini', 'Rolls-Royce', 'Bentley', 'Maserati', 'Aston Martin', 'McLaren'];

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
            const location = await Location.getCurrentPositionAsync({});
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

// US State name to abbreviation mapping
function getStateAbbreviation(stateName: string): string | null {
    const states: Record<string, string> = {
        'alabama': 'AL', 'alaska': 'AK', 'arizona': 'AZ', 'arkansas': 'AR', 'california': 'CA',
        'colorado': 'CO', 'connecticut': 'CT', 'delaware': 'DE', 'florida': 'FL', 'georgia': 'GA',
        'hawaii': 'HI', 'idaho': 'ID', 'illinois': 'IL', 'indiana': 'IN', 'iowa': 'IA',
        'kansas': 'KS', 'kentucky': 'KY', 'louisiana': 'LA', 'maine': 'ME', 'maryland': 'MD',
        'massachusetts': 'MA', 'michigan': 'MI', 'minnesota': 'MN', 'mississippi': 'MS', 'missouri': 'MO',
        'montana': 'MT', 'nebraska': 'NE', 'nevada': 'NV', 'new hampshire': 'NH', 'new jersey': 'NJ',
        'new mexico': 'NM', 'new york': 'NY', 'north carolina': 'NC', 'north dakota': 'ND', 'ohio': 'OH',
        'oklahoma': 'OK', 'oregon': 'OR', 'pennsylvania': 'PA', 'rhode island': 'RI', 'south carolina': 'SC',
        'south dakota': 'SD', 'tennessee': 'TN', 'texas': 'TX', 'utah': 'UT', 'vermont': 'VT',
        'virginia': 'VA', 'washington': 'WA', 'west virginia': 'WV', 'wisconsin': 'WI', 'wyoming': 'WY',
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
