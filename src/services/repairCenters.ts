import { supabase } from '../lib/supabase';
import { RepairCenter } from '../types';
import * as Location from 'expo-location';

// Google Places API configuration (optional - requires API key)
const GOOGLE_PLACES_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY || '';
const GOOGLE_PLACES_URL = 'https://maps.googleapis.com/maps/api/place/nearbysearch/json';

// Mock repair centers database (for demo - would be replaced with real DB)
const MOCK_REPAIR_CENTERS: Omit<RepairCenter, 'id' | 'created_at'>[] = [
    {
        name: "Maaco Collision Repair & Auto Painting",
        address: "1234 Main Street",
        city: "Los Angeles",
        state: "CA",
        zip_code: "90001",
        phone: "(555) 123-4567",
        email: "contact@maaco-la.com",
        website: "https://maaco.com",
        latitude: 0, // Will be offset from user location
        longitude: 0,
        rating: 4.2,
        review_count: 156,
        specialties: ["Collision Repair", "Auto Painting", "Dent Removal"],
        certifications: ["I-CAR Gold", "ASE Certified"],
        average_labor_rate: 95,
        is_verified: true,
        hours: {
            monday: "8:00 AM - 6:00 PM",
            tuesday: "8:00 AM - 6:00 PM",
            wednesday: "8:00 AM - 6:00 PM",
            thursday: "8:00 AM - 6:00 PM",
            friday: "8:00 AM - 6:00 PM",
            saturday: "9:00 AM - 3:00 PM",
            sunday: "Closed"
        }
    },
    {
        name: "Caliber Collision",
        address: "5678 Oak Avenue",
        city: "Los Angeles",
        state: "CA",
        zip_code: "90002",
        phone: "(555) 234-5678",
        email: "service@caliber.com",
        website: "https://calibercollision.com",
        latitude: 0,
        longitude: 0,
        rating: 4.5,
        review_count: 234,
        specialties: ["Collision Repair", "Insurance Claims", "Paintless Dent Repair"],
        certifications: ["I-CAR Gold", "OEM Certified", "ASE Certified"],
        average_labor_rate: 110,
        is_verified: true,
        hours: {
            monday: "7:30 AM - 5:30 PM",
            tuesday: "7:30 AM - 5:30 PM",
            wednesday: "7:30 AM - 5:30 PM",
            thursday: "7:30 AM - 5:30 PM",
            friday: "7:30 AM - 5:30 PM",
            saturday: "8:00 AM - 12:00 PM",
            sunday: "Closed"
        }
    },
    {
        name: "Service King Collision",
        address: "9012 Elm Street",
        city: "Los Angeles",
        state: "CA",
        zip_code: "90003",
        phone: "(555) 345-6789",
        website: "https://serviceking.com",
        latitude: 0,
        longitude: 0,
        rating: 4.3,
        review_count: 189,
        specialties: ["Full Collision Repair", "Lifetime Warranty", "Rental Assistance"],
        certifications: ["I-CAR Gold", "Tesla Approved"],
        average_labor_rate: 105,
        is_verified: true,
        hours: {
            monday: "8:00 AM - 6:00 PM",
            tuesday: "8:00 AM - 6:00 PM",
            wednesday: "8:00 AM - 6:00 PM",
            thursday: "8:00 AM - 6:00 PM",
            friday: "8:00 AM - 6:00 PM",
            saturday: "9:00 AM - 1:00 PM",
            sunday: "Closed"
        }
    },
    {
        name: "Gerber Collision & Glass",
        address: "3456 Pine Road",
        city: "Los Angeles",
        state: "CA",
        zip_code: "90004",
        phone: "(555) 456-7890",
        email: "info@gerbercollision.com",
        website: "https://gerbercollision.com",
        latitude: 0,
        longitude: 0,
        rating: 4.1,
        review_count: 145,
        specialties: ["Collision Repair", "Glass Replacement", "ADAS Calibration"],
        certifications: ["I-CAR", "ASE Certified"],
        average_labor_rate: 90,
        is_verified: true,
        hours: {
            monday: "8:00 AM - 5:30 PM",
            tuesday: "8:00 AM - 5:30 PM",
            wednesday: "8:00 AM - 5:30 PM",
            thursday: "8:00 AM - 5:30 PM",
            friday: "8:00 AM - 5:30 PM",
            saturday: "Closed",
            sunday: "Closed"
        }
    },
    {
        name: "ABRA Auto Body & Glass",
        address: "7890 Cedar Lane",
        city: "Los Angeles",
        state: "CA",
        zip_code: "90005",
        phone: "(555) 567-8901",
        website: "https://abraauto.com",
        latitude: 0,
        longitude: 0,
        rating: 4.4,
        review_count: 178,
        specialties: ["Auto Body Repair", "Glass Services", "Fleet Services"],
        certifications: ["I-CAR Gold", "Honda ProFirst", "Nissan Certified"],
        average_labor_rate: 100,
        is_verified: true,
        hours: {
            monday: "7:00 AM - 6:00 PM",
            tuesday: "7:00 AM - 6:00 PM",
            wednesday: "7:00 AM - 6:00 PM",
            thursday: "7:00 AM - 6:00 PM",
            friday: "7:00 AM - 6:00 PM",
            saturday: "8:00 AM - 2:00 PM",
            sunday: "Closed"
        }
    },
    {
        name: "Fix Auto",
        address: "2345 Maple Drive",
        city: "Los Angeles",
        state: "CA",
        zip_code: "90006",
        phone: "(555) 678-9012",
        email: "appointments@fixauto.com",
        latitude: 0,
        longitude: 0,
        rating: 4.0,
        review_count: 98,
        specialties: ["Collision Repair", "Paintless Dent Repair", "Detailing"],
        certifications: ["I-CAR", "ASE Certified"],
        average_labor_rate: 85,
        is_verified: false,
        hours: {
            monday: "8:00 AM - 5:00 PM",
            tuesday: "8:00 AM - 5:00 PM",
            wednesday: "8:00 AM - 5:00 PM",
            thursday: "8:00 AM - 5:00 PM",
            friday: "8:00 AM - 5:00 PM",
            saturday: "By Appointment",
            sunday: "Closed"
        }
    }
];

export interface NearbySearchResult {
    centers: RepairCenter[];
    userLocation: {
        latitude: number;
        longitude: number;
    } | null;
}

export async function getNearbyRepairCenters(
    radiusKm: number = 25,
    userLat?: number,
    userLng?: number
): Promise<NearbySearchResult> {
    let latitude = userLat;
    let longitude = userLng;

    // Get user location if not provided
    if (!latitude || !longitude) {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status === 'granted') {
                // Try last known position first (faster, works without GPS fix)
                const last = await Location.getLastKnownPositionAsync();
                if (last) {
                    latitude = last.coords.latitude;
                    longitude = last.coords.longitude;
                } else {
                    // Fall back to current position with timeout
                    const location = await Promise.race([
                        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
                        new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000)),
                    ]);
                    if (location) {
                        latitude = location.coords.latitude;
                        longitude = location.coords.longitude;
                    }
                }
            }
        } catch {
            // Location unavailable — will use default below
        }
    }

    // Default to LA if no location available
    if (!latitude || !longitude) {
        latitude = 34.0522;
        longitude = -118.2437;
    }

    // If Google Places API key is configured, use real data
    if (GOOGLE_PLACES_API_KEY) {
        try {
            const centers = await fetchGooglePlacesRepairCenters(latitude, longitude, radiusKm * 1000);
            return {
                centers,
                userLocation: { latitude, longitude }
            };
        } catch (error) {
            console.error('Google Places API error:', error);
        }
    }

    // Fallback to mock data with offset locations
    const centers: RepairCenter[] = MOCK_REPAIR_CENTERS.map((center, index) => {
        // Create offset patterns around user location
        const angle = (index / MOCK_REPAIR_CENTERS.length) * 2 * Math.PI;
        const distance = 0.02 + (index * 0.01); // ~2-8km offsets

        return {
            ...center,
            id: `mock-${index + 1}`,
            latitude: latitude! + (Math.cos(angle) * distance),
            longitude: longitude! + (Math.sin(angle) * distance),
            created_at: new Date().toISOString(),
        };
    });

    return {
        centers,
        userLocation: { latitude, longitude }
    };
}

async function fetchGooglePlacesRepairCenters(
    lat: number,
    lng: number,
    radiusMeters: number
): Promise<RepairCenter[]> {
    const url = `${GOOGLE_PLACES_URL}?location=${lat},${lng}&radius=${radiusMeters}&type=car_repair&key=${GOOGLE_PLACES_API_KEY}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK') {
        throw new Error(`Google Places API error: ${data.status}`);
    }

    return data.results.map((place: any, index: number) => ({
        id: place.place_id,
        name: place.name,
        address: place.vicinity,
        city: '',
        state: '',
        zip_code: '',
        phone: '',
        latitude: place.geometry.location.lat,
        longitude: place.geometry.location.lng,
        rating: place.rating || 0,
        review_count: place.user_ratings_total || 0,
        specialties: place.types || [],
        certifications: [],
        average_labor_rate: 90, // Default
        is_verified: false,
        hours: {
            monday: 'Contact for hours',
            tuesday: 'Contact for hours',
            wednesday: 'Contact for hours',
            thursday: 'Contact for hours',
            friday: 'Contact for hours',
            saturday: 'Contact for hours',
            sunday: 'Contact for hours',
        },
        created_at: new Date().toISOString(),
    }));
}

export function calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
): number {
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; // Distance in km
    return Math.round(d * 10) / 10; // Round to 1 decimal
}

function deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
}

export async function getRepairCenterDetails(centerId: string): Promise<RepairCenter | null> {
    // Check if it's a mock center
    if (centerId.startsWith('mock-')) {
        const index = parseInt(centerId.replace('mock-', '')) - 1;
        if (index >= 0 && index < MOCK_REPAIR_CENTERS.length) {
            return {
                ...MOCK_REPAIR_CENTERS[index],
                id: centerId,
                latitude: 0,
                longitude: 0,
                created_at: new Date().toISOString(),
            };
        }
    }

    // Try to fetch from Supabase
    const { data, error } = await supabase
        .from('repair_centers')
        .select('*')
        .eq('id', centerId)
        .single();

    if (error) {
        console.error('Error fetching repair center:', error);
        return null;
    }

    return data;
}

export async function requestQuote(
    centerId: string,
    assessmentId: string,
    message?: string
): Promise<{ success: boolean; quoteRequestId?: string; error?: string }> {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            return { success: false, error: 'User not authenticated' };
        }

        const { data, error } = await supabase
            .from('quote_requests')
            .insert({
                user_id: user.id,
                repair_center_id: centerId,
                assessment_id: assessmentId,
                message: message || '',
                status: 'pending',
            })
            .select()
            .single();

        if (error) throw error;

        return { success: true, quoteRequestId: data.id };
    } catch (error: any) {
        console.error('Error requesting quote:', error);
        return { success: false, error: error.message };
    }
}

export async function getUserQuoteRequests(): Promise<any[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
        .from('quote_requests')
        .select(`
            *,
            repair_centers (*),
            assessments (*)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching quote requests:', error);
        return [];
    }

    return data || [];
}
