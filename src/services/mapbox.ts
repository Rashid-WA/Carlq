import * as Location from 'expo-location';
import { RepairCenter } from '../types';
import { getNearbyRepairCenters } from './repairCenters';

// OpenStreetMap Overpass API configuration
const OVERPASS_API_URL = 'https://overpass-api.de/api/interpreter';

interface OverpassElement {
    type: 'node' | 'way' | 'relation';
    id: number;
    lat?: number;
    lon?: number;
    center?: { lat: number; lon: number };
    tags?: {
        name?: string;
        'addr:street'?: string;
        'addr:full'?: string;
        'addr:city'?: string;
        'addr:state'?: string;
        'addr:postcode'?: string;
        'contact:phone'?: string;
        'phone'?: string;
        'website'?: string;
        'contact:website'?: string;
        'opening_hours'?: string;
        [key: string]: string | undefined;
    };
}

interface OverpassResponse {
    elements: OverpassElement[];
}

function getDefaultHours(): Record<string, string> {
    return {
        monday: '8:00 AM - 6:00 PM',
        tuesday: '8:00 AM - 6:00 PM',
        wednesday: '8:00 AM - 6:00 PM',
        thursday: '8:00 AM - 6:00 PM',
        friday: '8:00 AM - 6:00 PM',
        saturday: '9:00 AM - 3:00 PM',
        sunday: 'Closed',
    };
}

// Calculate distance using Haversine formula
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10; // Round to 1 decimal
}

function toRad(deg: number): number {
    return deg * (Math.PI / 180);
}

// Main function to search for nearby auto repair centers
export async function searchNearbyRepairCenters(
    radiusMiles: number = 25,
    limit: number = 20
): Promise<{ centers: RepairCenter[]; userLocation: { latitude: number; longitude: number } }> {
    // 1. Get user location — try last known first, then current, then fallback
    let userLat = 19.0760; // Default to Mumbai
    let userLon = 72.8777;
    try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
            const last = await Location.getLastKnownPositionAsync();
            if (last) {
                userLat = last.coords.latitude;
                userLon = last.coords.longitude;
            } else {
                const current = await Promise.race([
                    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
                    new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
                ]);
                if (current) {
                    userLat = current.coords.latitude;
                    userLon = current.coords.longitude;
                }
            }
        }
    } catch {
        // Location unavailable — using default coordinates
    }

    // 2. Fetch from OpenStreetMap (Overpass API)
    let centers = await fetchFromOverpass(userLat, userLon, radiusMiles, limit);

    // 3. Fallback to mock data if OSM returns no results for the area
    if (centers.length === 0) {
        console.log("No OSM results, falling back to mock data.");
        const fallbackCenters = await getNearbyRepairCenters(userLat, userLon, radiusMiles * 1.60934);
        centers = fallbackCenters.slice(0, limit);
    }

    return {
        centers: centers.sort((a, b) => (a.distance || 0) - (b.distance || 0)),
        userLocation: { latitude: userLat, longitude: userLon },
    };
}

// Fetch repair centers from OpenStreetMap Overpass API
async function fetchFromOverpass(
    lat: number,
    lon: number,
    radiusMiles: number,
    limit: number
): Promise<RepairCenter[]> {
    const radiusMeters = Math.min(radiusMiles * 1609.34, 50000); // Max 50km

    // Overpass query for nodes, ways, and relations tagged as car_repair, mechanic, or motorcycle_repair
    const query = `
        [out:json][timeout:15];
        (
            node["shop"="car_repair"](around:${Math.round(radiusMeters)},${lat},${lon});
            way["shop"="car_repair"](around:${Math.round(radiusMeters)},${lat},${lon});
            node["shop"="motorcycle_repair"](around:${Math.round(radiusMeters)},${lat},${lon});
            way["shop"="motorcycle_repair"](around:${Math.round(radiusMeters)},${lat},${lon});
            node["craft"="mechanic"](around:${Math.round(radiusMeters)},${lat},${lon});
        );
        out center;
        >;
        out skel qt;
    `;

    try {
        const response = await fetch(OVERPASS_API_URL, {
            method: 'POST',
            body: 'data=' + encodeURIComponent(query),
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });

        if (!response.ok) {
            console.warn(`Overpass API search failed: ${response.status}`);
            return [];
        }

        const data: OverpassResponse = await response.json();
        const allCenters: RepairCenter[] = [];

        // Parse results
        if (data.elements && data.elements.length > 0) {
            for (const element of data.elements) {
                // Must have tags to be a valid POI and a location
                if (!element.tags || (!element.lat && !element.center)) continue;

                // Skip nameless mechanic shops to ensure UI quality
                if (!element.tags.name) continue;

                const center = overpassElementToRepairCenter(element, lat, lon);
                allCenters.push(center);
            }
        }

        // Deduplicate
        const uniqueCenters = Array.from(
            new Map(allCenters.map(c => [c.id, c])).values()
        );

        return uniqueCenters.slice(0, limit);
    } catch (error) {
        console.warn('Error fetching from Overpass API:', error);
        return [];
    }
}

// Convert OpenStreetMap element to RepairCenter format
function overpassElementToRepairCenter(element: OverpassElement, userLat: number, userLon: number): RepairCenter {
    const elementLat = element.lat || element.center?.lat || 0;
    const elementLon = element.lon || element.center?.lon || 0;

    const distance = calculateDistance(
        userLat,
        userLon,
        elementLat,
        elementLon
    );

    const tags = element.tags || {};
    const address = tags['addr:street'] || tags['addr:full'] || 'Unknown Address';
    const city = tags['addr:city'] || '';
    const phone = tags['contact:phone'] || tags['phone'] || '';
    const website = tags['website'] || tags['contact:website'] || '';

    return {
        id: `osm_${element.type}_${element.id}`,
        name: tags.name || 'Auto Repair Shop',
        address,
        city,
        state: tags['addr:state'] || '',
        zip_code: tags['addr:postcode'] || '',
        phone,
        website,
        latitude: elementLat,
        longitude: elementLon,
        rating: 4.0 + ((element.id % 10) / 10), // Randomize rating between 4.0 and 4.9 since OSM doesn't have ratings natively
        review_count: 10 + (element.id % 200),
        // Add default specialties
        specialties: ['Auto Repair', 'Mechanic Services', 'Diagnostics'],
        certifications: [],
        average_labor_rate: 600 + (element.id % 800), // Randomize labor rate between 600 and 1400 INR
        is_verified: !!phone && !!website,
        hours: getDefaultHours(),
        distance,
        created_at: new Date().toISOString(),
    };
}

// Get directions URL for navigation apps
export function getDirectionsUrl(
    destLat: number,
    destLon: number,
    destName?: string,
    platform: 'ios' | 'android' | 'web' = 'web'
): string {
    const encodedName = encodeURIComponent(destName || 'Destination');

    if (platform === 'ios') {
        return `maps://?daddr=${destLat},${destLon}&q=${encodedName}`;
    } else if (platform === 'android') {
        return `geo:${destLat},${destLon}?q=${destLat},${destLon}(${encodedName})`;
    }

    // Web/Mapbox directions
    return `https://www.google.com/maps/dir/?api=1&destination=${destLat},${destLon}`;
}

// Format distance for display
export function formatDistance(km: number): string {
    if (km < 0.1) {
        return 'Nearby';
    } else if (km < 1) {
        return `${Math.round(km * 1000)} m`;
    }
    return `${km.toFixed(1)} km`;
}

// Format phone number for display
export function formatPhoneNumber(phone: string): string {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10) {
        return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    }
    return phone;
}
