import { supabase } from '../lib/supabase';
import {
    EcuTuningSession,
    EcuTuningInput,
    TuningProfile,
    TuningStage,
} from '../types';

// ─── Tuning Profile Definitions ──────────────────────────────────────────────

export const TUNING_PROFILES: TuningProfile[] = [
    {
        id: 'stage1',
        label: 'Stage 1',
        description: 'Software-only remap. Safe for stock hardware. Optimises fueling, ignition timing, and boost pressure.',
        powerGain: '+15–30 HP',
        torqueGain: '+20–50 Nm',
        fuelEconomy: '+5–10%',
        riskLevel: 'Low',
        riskColor: '#10B981',
        averageCost: '₹15,000–₹35,000',
        recommendedFor: 'Daily drivers seeking a noticeable improvement without hardware changes.',
        icon: 'speedometer',
        gradient: ['#10B981', '#059669'],
    },
    {
        id: 'stage2',
        label: 'Stage 2',
        description: 'Requires upgraded exhaust and intake. Unlocks considerably more power with enhanced torque delivery.',
        powerGain: '+30–70 HP',
        torqueGain: '+50–100 Nm',
        fuelEconomy: '+2–6%',
        riskLevel: 'Medium',
        riskColor: '#F59E0B',
        averageCost: '₹35,000–₹70,000',
        recommendedFor: 'Enthusiasts with upgraded hardware wanting serious performance gains.',
        icon: 'rocket-launch',
        gradient: ['#F59E0B', '#D97706'],
    },
    {
        id: 'stage3',
        label: 'Stage 3',
        description: 'Full hardware build — upgraded turbo, intercooler, injectors, and fuelling required. Maximum performance.',
        powerGain: '+80–200+ HP',
        torqueGain: '+100–250+ Nm',
        fuelEconomy: 'Variable',
        riskLevel: 'High',
        riskColor: '#EF4444',
        averageCost: '₹70,000–₹1,50,000+',
        recommendedFor: 'Track-focused builds with full supporting modifications.',
        icon: 'fire',
        gradient: ['#EF4444', '#DC2626'],
    },
    {
        id: 'custom',
        label: 'Custom Tune',
        description: 'Bespoke dyno-based map tailored to your exact setup, fuel type, and goals. Best accuracy.',
        powerGain: 'Custom',
        torqueGain: 'Custom',
        fuelEconomy: 'Custom',
        riskLevel: 'Medium',
        riskColor: '#6366F1',
        averageCost: '₹40,000–₹1,20,000',
        recommendedFor: 'High-performance or modified vehicles needing a fully custom calibration.',
        icon: 'tune-vertical',
        gradient: ['#6366F1', '#4F46E5'],
    },
];

export const ECU_BRANDS = [
    'APR', 'COBB Accessport', 'Ecutek', 'Remap UK', 'Quantum Tuning',
    'PPD Performance', 'RaceChip', 'Superchips', 'Mountune', 'Unitronic', 'Other',
];

export const TUNING_BENEFITS = [
    { icon: 'speedometer-slow', label: 'More Torque', description: 'Improved low-end pull and overtaking ability' },
    { icon: 'gas-station', label: 'Fuel Savings', description: 'Stage 1 tunes often improve fuel economy' },
    { icon: 'cog-sync', label: 'Throttle Response', description: 'Sharper, more immediate acceleration' },
    { icon: 'car-turbocharger', label: 'Boost Optimisation', description: 'Smoother, sustained boost delivery' },
    { icon: 'wrench-cog', label: 'Rev Limiter', description: 'Adjust limiter to match hardware upgrades' },
    { icon: 'chart-line', label: 'Dyno Verified', description: 'Professional dyno testing confirms gains' },
];

// ─── Supabase CRUD ────────────────────────────────────────────────────────────

export async function getUserTuningSessions(): Promise<EcuTuningSession[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
        .from('ecu_tuning_sessions')
        .select(`
            *,
            vehicles (*)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching tuning sessions:', error);
        return [];
    }

    return data || [];
}

export async function getTuningSessionById(id: string): Promise<EcuTuningSession | null> {
    const { data, error } = await supabase
        .from('ecu_tuning_sessions')
        .select(`
            *,
            vehicles (*)
        `)
        .eq('id', id)
        .single();

    if (error) {
        console.error('Error fetching tuning session:', error);
        return null;
    }

    return data;
}

export async function createTuningSession(input: EcuTuningInput): Promise<EcuTuningSession | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
        .from('ecu_tuning_sessions')
        .insert({
            ...input,
            user_id: user.id,
            status: input.status ?? 'pending',
        })
        .select(`
            *,
            vehicles (*)
        `)
        .single();

    if (error) {
        console.error('Error creating tuning session:', error);
        return null;
    }

    return data;
}

export async function updateTuningSession(
    id: string,
    updates: Partial<EcuTuningInput & { status: string; power_after: number; torque_after: number; completed_at: string }>
): Promise<EcuTuningSession | null> {
    const { data, error } = await supabase
        .from('ecu_tuning_sessions')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

    if (error) {
        console.error('Error updating tuning session:', error);
        return null;
    }

    return data;
}

export async function deleteTuningSession(id: string): Promise<boolean> {
    const { error } = await supabase
        .from('ecu_tuning_sessions')
        .delete()
        .eq('id', id);

    if (error) {
        console.error('Error deleting tuning session:', error);
        return false;
    }

    return true;
}

/** Returns the profile definition for a given stage. */
export function getProfileForStage(stage: TuningStage): TuningProfile {
    return TUNING_PROFILES.find(p => p.id === stage) ?? TUNING_PROFILES[0];
}

/** Format stage for display (e.g. 'stage1' → 'Stage 1') */
export function formatStageLabel(stage: TuningStage): string {
    if (stage === 'custom') return 'Custom Tune';
    return `Stage ${stage.replace('stage', '')}`;
}
