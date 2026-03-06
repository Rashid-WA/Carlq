import { RepairCenter } from '../types';

// Mock data for repair centers - In a real app, this would come from an API/Database
export const MOCK_REPAIR_CENTERS: RepairCenter[] = [
    {
        id: '1',
        name: "Metro City Auto Works",
        address: "124 Andheri East",
        city: "Mumbai",
        state: "MH",
        zip_code: "400069",
        phone: "+91 98765 43210",
        email: "contact@metroauto.in",
        website: "www.metrocityauto.in",
        latitude: 19.1136,
        longitude: 72.8697,
        rating: 4.8,
        review_count: 342,
        specialties: ["Collision Repair", "Paintless Dent Removal", "Frame Straightening"],
        certifications: ["I-CAR Gold Class", "ASE Certified", "Maruti Suzuki Certified"],
        average_labor_rate: 850,
        is_verified: true,
        hours: {
            monday: "8:00 AM - 6:00 PM",
            tuesday: "8:00 AM - 6:00 PM",
            wednesday: "8:00 AM - 6:00 PM",
            thursday: "8:00 AM - 6:00 PM",
            friday: "8:00 AM - 6:00 PM",
            saturday: "9:00 AM - 2:00 PM",
            sunday: "Closed"
        },
        created_at: new Date().toISOString()
    },
    {
        id: '2',
        name: "Delhi Capital Body Shop",
        address: "Phase 1, Okhla Industrial Area",
        city: "New Delhi",
        state: "DL",
        zip_code: "110020",
        phone: "+91 99887 76655",
        website: "www.delhibodyshop.com",
        latitude: 28.5273,
        longitude: 77.2793,
        rating: 4.5,
        review_count: 128,
        specialties: ["Paintless Dent Removal", "Bumper Repair", "Scratch Repair"],
        certifications: ["ASE Certified", "Hyundai Certified"],
        average_labor_rate: 750,
        is_verified: true,
        hours: {
            monday: "9:00 AM - 7:00 PM",
            tuesday: "9:00 AM - 7:00 PM",
            wednesday: "9:00 AM - 7:00 PM",
            thursday: "9:00 AM - 7:00 PM",
            friday: "9:00 AM - 7:00 PM",
            saturday: "9:00 AM - 5:00 PM",
            sunday: "Closed"
        },
        created_at: new Date().toISOString()
    },
    {
        id: '3',
        name: "Bangalore Tech Auto",
        address: "Koramangala 4th Block",
        city: "Bangalore",
        state: "KA",
        zip_code: "560034",
        phone: "+91 88990 01122",
        email: "service@blrtechauto.com",
        latitude: 12.9345,
        longitude: 77.6266,
        rating: 4.9,
        review_count: 512,
        specialties: ["European Vehicles", "Aluminum Repair", "Custom Paint"],
        certifications: ["BMW Certified", "Mercedes-Benz Certified", "I-CAR Gold Class"],
        average_labor_rate: 1100,
        is_verified: true,
        hours: {
            monday: "8:30 AM - 6:00 PM",
            tuesday: "8:30 AM - 6:00 PM",
            wednesday: "8:30 AM - 6:00 PM",
            thursday: "8:30 AM - 6:00 PM",
            friday: "8:30 AM - 6:00 PM",
            saturday: "Closed",
            sunday: "Closed"
        },
        created_at: new Date().toISOString()
    },
    {
        id: '4',
        name: "Pune Rapid Fixers",
        address: "Viman Nagar",
        city: "Pune",
        state: "MH",
        zip_code: "411014",
        phone: "+91 97654 32109",
        latitude: 18.5679,
        longitude: 73.9143,
        rating: 4.2,
        review_count: 89,
        specialties: ["Collision Repair", "Glass Replacement"],
        certifications: ["ASE Certified"],
        average_labor_rate: 700,
        is_verified: false,
        hours: {
            monday: "7:30 AM - 5:30 PM",
            tuesday: "7:30 AM - 5:30 PM",
            wednesday: "7:30 AM - 5:30 PM",
            thursday: "7:30 AM - 5:30 PM",
            friday: "7:30 AM - 5:30 PM",
            saturday: "8:00 AM - 12:00 PM",
            sunday: "Closed"
        },
        created_at: new Date().toISOString()
    },
    {
        id: '5',
        name: "Chennai Elite Collision",
        address: "Anna Nagar East",
        city: "Chennai",
        state: "TN",
        zip_code: "600102",
        phone: "+91 91234 56789",
        email: "info@elitecollision.in",
        website: "www.elitecollision.in",
        latitude: 13.0878,
        longitude: 80.2206,
        rating: 4.7,
        review_count: 245,
        specialties: ["Frame Straightening", "Electric Vehicles", "Color Matching"],
        certifications: ["I-CAR Gold Class", "Tesla Approved"],
        average_labor_rate: 950,
        is_verified: true,
        hours: {
            monday: "8:00 AM - 6:00 PM",
            tuesday: "8:00 AM - 6:00 PM",
            wednesday: "8:00 AM - 6:00 PM",
            thursday: "8:00 AM - 6:00 PM",
            friday: "8:00 AM - 6:00 PM",
            saturday: "10:00 AM - 3:00 PM",
            sunday: "Closed"
        },
        created_at: new Date().toISOString()
    },
    {
        id: '6',
        name: "Hyderabad Quick Repair",
        address: "Jubilee Hills",
        city: "Hyderabad",
        state: "TS",
        zip_code: "500033",
        phone: "+91 90123 45678",
        latitude: 17.4325,
        longitude: 78.4070,
        rating: 4.0,
        review_count: 56,
        specialties: ["Minor Dents", "Scratch Repair"],
        certifications: [],
        average_labor_rate: 650,
        is_verified: false,
        hours: {
            monday: "9:00 AM - 6:00 PM",
            tuesday: "9:00 AM - 6:00 PM",
            wednesday: "9:00 AM - 6:00 PM",
            thursday: "9:00 AM - 6:00 PM",
            friday: "9:00 AM - 6:00 PM",
            saturday: "9:00 AM - 6:00 PM",
            sunday: "Closed"
        },
        created_at: new Date().toISOString()
    }
];

export async function getNearbyRepairCenters(latitude: number, longitude: number, radiusKm: number = 25): Promise<RepairCenter[]> {
    // In a real app, this would query the database with PostGIS or similar
    // For now, we'll return all mock centers and calculate distance

    const { calculateDistance } = await import('./mapbox');

    const centersWithDistance = MOCK_REPAIR_CENTERS.map(center => {
        const distance = calculateDistance(latitude, longitude, center.latitude, center.longitude);
        return { ...center, distance };
    });

    // Sort by distance and return those within radius
    return centersWithDistance
        .filter(center => center.distance! <= radiusKm)
        .sort((a, b) => a.distance! - b.distance!);
}

export async function getRepairCenterDetails(id: string): Promise<RepairCenter | null> {
    // In a real app, fetch from database
    const center = MOCK_REPAIR_CENTERS.find(c => c.id === id);
    return center || null;
}

export async function requestQuote(repairCenterId: string, assessmentId: string, message?: string): Promise<{ success: boolean; error?: string }> {
    try {
        // In a real app, this would insert a record into a quotes table
        console.log(`[CarIQ] Quote requested for assessment ${assessmentId} at repair center ${repairCenterId}. Message: ${message}`);

        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1500));

        return { success: true };
    } catch (error: any) {
        console.error('[CarIQ] Error requesting quote:', error);
        return { success: false, error: error.message || 'Failed to request quote' };
    }
}
