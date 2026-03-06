-- ===========================================
-- ECU Tuning Sessions Table
-- ===========================================
CREATE TABLE IF NOT EXISTS public.ecu_tuning_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
    tuning_stage TEXT NOT NULL CHECK (tuning_stage IN ('stage1', 'stage2', 'stage3', 'custom')),
    tuner_name TEXT,
    notes TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'scheduled', 'completed', 'cancelled')),
    power_before INTEGER,
    power_after INTEGER,
    torque_before INTEGER,
    torque_after INTEGER,
    cost DECIMAL(10, 2),
    scheduled_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies for ecu_tuning_sessions
ALTER TABLE public.ecu_tuning_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own tuning sessions" ON public.ecu_tuning_sessions
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own tuning sessions" ON public.ecu_tuning_sessions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own tuning sessions" ON public.ecu_tuning_sessions
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own tuning sessions" ON public.ecu_tuning_sessions
    FOR DELETE USING (auth.uid() = user_id);

-- Admin can view all tuning sessions
CREATE POLICY "Admins can view all tuning sessions" ON public.ecu_tuning_sessions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles 
            WHERE user_profiles.user_id = auth.uid() 
            AND user_profiles.is_admin = TRUE
        )
    );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_ecu_tuning_sessions_user_id ON public.ecu_tuning_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_ecu_tuning_sessions_vehicle_id ON public.ecu_tuning_sessions(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_ecu_tuning_sessions_status ON public.ecu_tuning_sessions(status);
CREATE INDEX IF NOT EXISTS idx_ecu_tuning_sessions_created_at ON public.ecu_tuning_sessions(created_at DESC);

SELECT 'SUCCESS: ECU tuning sessions table created!' AS result;
