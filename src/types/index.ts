// Vehicle Types
export interface Vehicle {
    id: string;
    user_id: string;
    make: string;
    model: string;
    year: number;
    vin?: string;
    license_plate?: string;
    color?: string;
    mileage?: number;
    created_at: string;
    updated_at: string;
}

export interface VehicleInput {
    make: string;
    model: string;
    year: number;
    vin?: string;
    license_plate?: string;
    color?: string;
    mileage?: number;
}

// Assessment Types
export interface Assessment {
    id: string;
    user_id: string;
    vehicle_id?: string;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    image_url: string;
    total_estimated_cost: number;
    labor_cost: number;
    parts_cost: number;
    location_multiplier: number;
    region_code?: string;
    created_at: string;
    updated_at: string;
    damage_items?: DamageItem[];
    vehicle?: Vehicle;
}

export interface DamageItem {
    id: string;
    assessment_id: string;
    part_name: string;
    damage_type: 'scratch' | 'dent' | 'crack' | 'broken' | 'missing' | 'structural' | 'chip' | 'gouge' | 'scuff' | 'puncture' | 'corrosion' | 'hail' | 'flood' | 'fire'; // Widened
    severity: 'minor' | 'moderate' | 'severe';
    confidence_score: number;
    estimated_cost: number;
    labor_cost: number; // Changed from labor_hours
    parts_cost: number; // Changed from part_price
    bounding_box?: number[];
    created_at: string;
}

// Repair Center Types
export interface RepairCenter {
    id: string;
    name: string;
    address: string;
    city: string;
    state: string;
    zip_code: string;
    phone: string;
    email?: string;
    website?: string;
    latitude: number;
    longitude: number;
    rating: number;
    review_count: number;
    specialties: string[];
    certifications: string[];
    average_labor_rate: number;
    is_verified: boolean;
    hours: BusinessHours | Record<string, string>;
    distance?: number; // Distance from user in miles
    created_at: string;
}

export interface BusinessHours {
    monday: string;
    tuesday: string;
    wednesday: string;
    thursday: string;
    friday: string;
    saturday: string;
    sunday: string;
}

// Pricing Types
export interface RegionalPricing {
    region_code: string;
    region_name: string;
    labor_rate_multiplier: number;
    parts_markup_multiplier: number;
    base_labor_rate: number;
}

export interface PartPrice {
    part_id: string;
    part_name: string;
    oem_price: number;
    aftermarket_price: number;
    used_price: number;
    vehicle_make: string;
    vehicle_model: string;
    year_range_start: number;
    year_range_end: number;
}

// Report Types
export interface DamageReport {
    id: string;
    assessment_id: string;
    generated_at: string;
    report_url: string;
    report_type: 'summary' | 'detailed' | 'insurance';
}

// User Profile Types
export interface UserProfile {
    id: string;
    email: string;
    full_name?: string;
    phone?: string;
    address?: string;
    city?: string;
    state?: string;
    zip_code?: string;
    preferred_currency: string;
    notification_preferences: NotificationPreferences;
    created_at: string;
}

export interface NotificationPreferences {
    email_notifications: boolean;
    push_notifications: boolean;
    sms_notifications: boolean;
}

// Admin Types
export interface AdminStats {
    total_users: number;
    total_assessments: number;
    total_vehicles: number;
    assessments_today: number;
    revenue_estimate: number;
    average_damage_cost: number;
}

export interface AdminUser {
    id: string;
    email: string;
    role: 'user' | 'admin' | 'super_admin';
    created_at: string;
    last_login?: string;
    assessment_count: number;
}

// ─── ECU Tuning Types ────────────────────────────────────────────────────────

export type TuningStage = 'stage1' | 'stage2' | 'stage3' | 'custom';
export type TuningStatus = 'pending' | 'scheduled' | 'completed' | 'cancelled';

export interface TuningProfile {
    id: TuningStage;
    label: string;
    description: string;
    powerGain: string;
    torqueGain: string;
    fuelEconomy: string;
    riskLevel: 'Low' | 'Medium' | 'High';
    riskColor: string;
    averageCost: string;
    recommendedFor: string;
    icon: string;
    gradient: [string, string];
}

export interface EcuTuningSession {
    id: string;
    user_id: string;
    vehicle_id?: string;
    vehicle?: Vehicle;
    tuning_stage: TuningStage;
    tuner_name?: string;
    notes?: string;
    status: TuningStatus;
    power_before?: number;
    power_after?: number;
    torque_before?: number;
    torque_after?: number;
    cost?: number;
    scheduled_at?: string;
    completed_at?: string;
    created_at: string;
    updated_at: string;
}

export interface EcuTuningInput {
    vehicle_id?: string;
    tuning_stage: TuningStage;
    tuner_name?: string;
    notes?: string;
    status?: TuningStatus;
    power_before?: number;
    torque_before?: number;
    cost?: number;
    scheduled_at?: string;
}

