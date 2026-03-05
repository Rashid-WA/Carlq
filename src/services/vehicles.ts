import { supabase } from '../lib/supabase';
import { Vehicle, VehicleInput } from '../types';

// VIN Decoder API (using NHTSA free API)
const VIN_DECODER_URL = 'https://vpic.nhtsa.dot.gov/api/vehicles/decodevin';

export interface VINDecodeResult {
    make: string;
    model: string;
    year: number;
    bodyClass: string;
    engineType: string;
    fuelType: string;
    driveType: string;
    doors: number;
    trim: string;
}

export async function decodeVIN(vin: string): Promise<VINDecodeResult | null> {
    try {
        const response = await fetch(`${VIN_DECODER_URL}/${vin}?format=json`);
        const data = await response.json();

        if (!data.Results) return null;

        const results = data.Results;
        const getValue = (variableId: number) => {
            const item = results.find((r: any) => r.VariableId === variableId);
            return item?.Value || '';
        };

        return {
            make: getValue(26), // Make
            model: getValue(28), // Model
            year: parseInt(getValue(29)) || new Date().getFullYear(), // ModelYear
            bodyClass: getValue(5), // BodyClass
            engineType: getValue(13), // EngineConfiguration
            fuelType: getValue(24), // FuelTypePrimary
            driveType: getValue(15), // DriveType
            doors: parseInt(getValue(14)) || 4, // Doors
            trim: getValue(38), // Trim
        };
    } catch (error) {
        console.error('VIN decode error:', error);
        return null;
    }
}

export async function getUserVehicles(): Promise<Vehicle[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching vehicles:', error);
        return [];
    }

    return data || [];
}

export async function getVehicleById(id: string): Promise<Vehicle | null> {
    const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .eq('id', id)
        .single();

    if (error) {
        console.error('Error fetching vehicle:', error);
        return null;
    }

    return data;
}

export async function createVehicle(vehicle: VehicleInput): Promise<Vehicle | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
        .from('vehicles')
        .insert({
            ...vehicle,
            user_id: user.id,
        })
        .select()
        .single();

    if (error) {
        console.error('Error creating vehicle:', error);
        return null;
    }

    return data;
}

export async function updateVehicle(id: string, updates: Partial<VehicleInput>): Promise<Vehicle | null> {
    const { data, error } = await supabase
        .from('vehicles')
        .update({
            ...updates,
            updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

    if (error) {
        console.error('Error updating vehicle:', error);
        return null;
    }

    return data;
}

export async function deleteVehicle(id: string): Promise<boolean> {
    const { error } = await supabase
        .from('vehicles')
        .delete()
        .eq('id', id);

    if (error) {
        console.error('Error deleting vehicle:', error);
        return false;
    }

    return true;
}

// Common vehicle makes for dropdown
export const VEHICLE_MAKES = [
    'Acura', 'Alfa Romeo', 'Aston Martin', 'Audi', 'Bentley', 'BMW', 'Buick',
    'Cadillac', 'Chevrolet', 'Chrysler', 'Dodge', 'Ferrari', 'Fiat', 'Ford',
    'Genesis', 'GMC', 'Honda', 'Hyundai', 'Infiniti', 'Jaguar', 'Jeep', 'Kia',
    'Lamborghini', 'Land Rover', 'Lexus', 'Lincoln', 'Lotus', 'Maserati',
    'Mazda', 'McLaren', 'Mercedes-Benz', 'Mini', 'Mitsubishi', 'Nissan',
    'Polestar', 'Porsche', 'Ram', 'Rivian', 'Rolls-Royce', 'Subaru', 'Tesla',
    'Toyota', 'Volkswagen', 'Volvo'
];

// Generate years from current year back to 1990
export const VEHICLE_YEARS = Array.from(
    { length: new Date().getFullYear() - 1989 },
    (_, i) => new Date().getFullYear() - i
);

// Common colors
export const VEHICLE_COLORS = [
    'Black', 'White', 'Silver', 'Gray', 'Red', 'Blue', 'Green', 'Brown',
    'Beige', 'Orange', 'Yellow', 'Gold', 'Purple', 'Pink', 'Other'
];
