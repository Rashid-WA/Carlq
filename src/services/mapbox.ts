import * as Location from 'expo-location';
import { RepairCenter } from '../types';
import { getNearbyRepairCenters } from './repairCenters';

// Google Places API configuration
const GOOGLE_PLACES_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY || '';
const GOOGLE_PLACES_URL = 'https://maps.googleapis.com/maps/api/place';

interface GooglePlaceResult {
    place_id: string;
    name: string;
    vicinity: string;
    geometry: {
        location: {
            lat: number;
            lng: number;
        };
    };
    rating?: number;
    user_ratings_total?: number;
    opening_hours?: {
        open_now?: boolean;
        weekday_text?: string[];
    };
    photos?: Array<{
        photo_reference: string;
    }>;
    types?: string[];
    business_status?: string;
}

interface GooglePlacesResponse {
    results: GooglePlaceResult[];
    status: string;
    next_page_token?: string;
    error_message?: string;
}

interface GooglePlaceDetails {
    formatted_phone_number?: string;
    international_phone_number?: string;
    website?: string;
    formatted_address?: string;
    address_components?: Array<{
        long_name: string;
        short_name: string;
        types: string[];
    }>;
    opening_hours?: {
        weekday_text?: string[];
    };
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
    const R = 3959; // Earth's radius in miles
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
    if (!GOOGLE_PLACES_API_KEY || GOOGLE_PLACES_API_KEY === 'YOUR_GOOGLE_PLACES_API_KEY') {
        const fallback = await getNearbyRepairCenters(radiusMiles * 1.60934);
        const withDistance = fallback.centers.map((center) => ({
            ...center,
            distance: fallback.userLocation
                ? calculateDistance(
                    fallback.userLocation.latitude,
                    fallback.userLocation.longitude,
                    center.latitude,
                    center.longitude
                )
                : center.distance,
        }));

        return {
            centers: withDistance.slice(0, limit),
            userLocation: fallback.userLocation || { latitude: 34.0522, longitude: -118.2437 },
        };
    }

    // Get user location — try last known first, then current, then fallback
    let userLat = 34.0522;
    let userLon = -118.2437;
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
                    new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000)),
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
    
    // Search for auto repair shops using Google Places API
    const centers = await fetchFromGooglePlaces(userLat, userLon, radiusMiles, limit);
    
    return {
        centers: centers.sort((a, b) => (a.distance || 0) - (b.distance || 0)),
        userLocation: { latitude: userLat, longitude: userLon },
    };
}

// Fetch repair centers from Google Places Nearby Search API
async function fetchFromGooglePlaces(
    lat: number,
    lon: number,
    radiusMiles: number,
    limit: number
): Promise<RepairCenter[]> {
    const radiusMeters = Math.min(radiusMiles * 1609.34, 50000); // Max 50km for Google Places
    
    // Types to search for auto repair businesses
    const placeTypes = ['car_repair', 'car_dealer'];
    const allCenters: RepairCenter[] = [];
    
    for (const type of placeTypes) {
        try {
            const url = new URL(`${GOOGLE_PLACES_URL}/nearbysearch/json`);
            url.searchParams.set('location', `${lat},${lon}`);
            url.searchParams.set('radius', String(Math.round(radiusMeters)));
            url.searchParams.set('type', type);
            url.searchParams.set('key', GOOGLE_PLACES_API_KEY);
            
            const response = await fetch(url.toString());
            
            if (!response.ok) {
                console.warn(`Google Places search failed for ${type}: ${response.status}`);
                continue;
            }
            
            const data: GooglePlacesResponse = await response.json();
            
            if (data.status === 'REQUEST_DENIED') {
                throw new Error(data.error_message || 'Google Places API request denied');
            }
            
            if (data.status === 'OK' && data.results) {
                for (const place of data.results) {
                    if (place.business_status === 'CLOSED_PERMANENTLY') continue;
                    
                    const center = googlePlaceToRepairCenter(place, lat, lon);
                    allCenters.push(center);
                }
            }
        } catch (error) {
            console.warn(`Error searching for ${type}:`, error);
            throw error;
        }
    }
    
    // Also search with keyword for more comprehensive results
    try {
        const keywordUrl = new URL(`${GOOGLE_PLACES_URL}/nearbysearch/json`);
        keywordUrl.searchParams.set('location', `${lat},${lon}`);
        keywordUrl.searchParams.set('radius', String(Math.round(radiusMeters)));
        keywordUrl.searchParams.set('keyword', 'auto repair body shop mechanic');
        keywordUrl.searchParams.set('key', GOOGLE_PLACES_API_KEY);
        
        const response = await fetch(keywordUrl.toString());
        
        if (response.ok) {
            const data: GooglePlacesResponse = await response.json();
            
            if (data.status === 'OK' && data.results) {
                for (const place of data.results) {
                    if (place.business_status === 'CLOSED_PERMANENTLY') continue;
                    
                    const center = googlePlaceToRepairCenter(place, lat, lon);
                    allCenters.push(center);
                }
            }
        }
    } catch (error) {
        console.warn('Error with keyword search:', error);
    }
    
    // Remove duplicates by place_id
    const uniqueCenters = Array.from(
        new Map(allCenters.map(c => [c.id, c])).values()
    );
    
    return uniqueCenters.slice(0, limit);
}

// Convert Google Place result to RepairCenter format
function googlePlaceToRepairCenter(place: GooglePlaceResult, userLat: number, userLon: number): RepairCenter {
    const distance = calculateDistance(
        userLat,
        userLon,
        place.geometry.location.lat,
        place.geometry.location.lng
    );
    
    // Parse address components from vicinity
    const addressParts = place.vicinity?.split(', ') || [];
    
    return {
        id: place.place_id,
        name: place.name,
        address: addressParts[0] || place.vicinity || '',
        city: addressParts[1] || '',
        state: '',
        zip_code: '',
        phone: '', // Would need Place Details API call
        website: '', // Would need Place Details API call
        latitude: place.geometry.location.lat,
        longitude: place.geometry.location.lng,
        rating: place.rating || 4.0,
        review_count: place.user_ratings_total || 0,
        specialties: getSpecialtiesFromTypes(place.types || []),
        certifications: [],
        average_labor_rate: 85 + (place.place_id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % 40),
        is_verified: (place.user_ratings_total || 0) > 50,
        hours: getDefaultHours(),
        distance,
        created_at: new Date().toISOString(),
    };
}

// Get specialties from Google place types
function getSpecialtiesFromTypes(types: string[]): string[] {
    const specialtyMap: Record<string, string> = {
        'car_repair': 'Auto Repair',
        'car_dealer': 'Dealership Service',
        'car_wash': 'Car Wash',
        'gas_station': 'Quick Service',
        'parking': 'Parking Available',
    };
    
    const specialties = types
        .map(t => specialtyMap[t])
        .filter(Boolean);
    
    return specialties.length > 0 ? specialties : ['Auto Repair', 'Maintenance'];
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
export function formatDistance(miles: number): string {
    if (miles < 0.1) {
        return 'Nearby';
    } else if (miles < 1) {
        return `${Math.round(miles * 5280)} ft`;
    }
    return `${miles.toFixed(1)} mi`;
}

// Format phone number for display
export function formatPhoneNumber(phone: string): string {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10) {
        return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    }
    return phone;
}
