-- CarIQ Database Schema
-- Run this in Supabase SQL Editor to set up all required tables

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ===========================================
-- User Profiles Table
-- ===========================================
CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
    full_name TEXT,
    phone TEXT,
    avatar_url TEXT,
    is_admin BOOLEAN DEFAULT FALSE,
    pricing_state TEXT DEFAULT 'MH',
    notifications_enabled BOOLEAN DEFAULT TRUE,
    dark_mode BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies for user_profiles
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON public.user_profiles
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON public.user_profiles
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" ON public.user_profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own profile" ON public.user_profiles
    FOR DELETE USING (auth.uid() = user_id);

-- ===========================================
-- Vehicles Table
-- ===========================================
CREATE TABLE IF NOT EXISTS public.vehicles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    vin TEXT,
    license_plate TEXT,
    make TEXT NOT NULL,
    model TEXT NOT NULL,
    year INTEGER NOT NULL,
    color TEXT,
    body_type TEXT,
    fuel_type TEXT,
    engine TEXT,
    transmission TEXT,
    drive_type TEXT,
    category TEXT DEFAULT 'standard' CHECK (category IN ('economy', 'standard', 'luxury')),
    mileage INTEGER,
    image_url TEXT,
    is_primary BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies for vehicles
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own vehicles" ON public.vehicles
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own vehicles" ON public.vehicles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own vehicles" ON public.vehicles
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own vehicles" ON public.vehicles
    FOR DELETE USING (auth.uid() = user_id);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_vehicles_user_id ON public.vehicles(user_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_vin ON public.vehicles(vin);

-- ===========================================
-- Assessments Table
-- ===========================================
CREATE TABLE IF NOT EXISTS public.assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    image_url TEXT NOT NULL,
    total_estimated_cost DECIMAL(10, 2),
    parts_cost DECIMAL(10, 2),
    labor_cost DECIMAL(10, 2),
    labor_hours DECIMAL(10, 2),
    location_multiplier DECIMAL(10, 4),
    region_code TEXT,
    confidence_score DECIMAL(3, 2),
    ai_response JSONB,
    location TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies for assessments
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own assessments" ON public.assessments
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own assessments" ON public.assessments
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own assessments" ON public.assessments
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own assessments" ON public.assessments
    FOR DELETE USING (auth.uid() = user_id);

-- Admin can view all assessments
CREATE POLICY "Admins can view all assessments" ON public.assessments
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles 
            WHERE user_profiles.user_id = auth.uid() 
            AND user_profiles.is_admin = TRUE
        )
    );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_assessments_user_id ON public.assessments(user_id);
CREATE INDEX IF NOT EXISTS idx_assessments_vehicle_id ON public.assessments(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_assessments_status ON public.assessments(status);
CREATE INDEX IF NOT EXISTS idx_assessments_created_at ON public.assessments(created_at DESC);

-- ===========================================
-- Damage Items Table
-- ===========================================
CREATE TABLE IF NOT EXISTS public.damage_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assessment_id UUID REFERENCES public.assessments(id) ON DELETE CASCADE NOT NULL,
    part_name TEXT NOT NULL,
    damage_type TEXT,
    severity TEXT CHECK (severity IN ('minor', 'moderate', 'severe')),
    confidence_score DECIMAL(5, 4),
    estimated_cost DECIMAL(10, 2) DEFAULT 0,
    parts_cost DECIMAL(10, 2) DEFAULT 0,
    labor_cost DECIMAL(10, 2) DEFAULT 0,
    labor_hours DECIMAL(10, 2),
    part_price DECIMAL(10, 2),
    location TEXT,
    bounding_box JSONB, -- {x, y, width, height}
    repair_method TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies for damage_items
ALTER TABLE public.damage_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own damage items" ON public.damage_items
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.assessments 
            WHERE assessments.id = damage_items.assessment_id 
            AND assessments.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert damage items for own assessments" ON public.damage_items
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.assessments 
            WHERE assessments.id = damage_items.assessment_id 
            AND assessments.user_id = auth.uid()
        )
    );

-- Index
CREATE INDEX IF NOT EXISTS idx_damage_items_assessment_id ON public.damage_items(assessment_id);

-- ===========================================
-- Repair Centers Table
-- ===========================================
CREATE TABLE IF NOT EXISTS public.repair_centers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    phone TEXT,
    email TEXT,
    website TEXT,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    rating DECIMAL(2, 1),
    review_count INTEGER DEFAULT 0,
    average_labor_rate DECIMAL(6, 2),
    certifications TEXT[],
    specialties TEXT[],
    hours JSONB, -- {"monday": {"open": "8:00", "close": "18:00"}, ...}
    image_url TEXT,
    is_verified BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Public read access for repair centers
ALTER TABLE public.repair_centers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active repair centers" ON public.repair_centers
    FOR SELECT USING (is_active = TRUE);

-- Geospatial index (if PostGIS is enabled)
-- CREATE INDEX IF NOT EXISTS idx_repair_centers_location ON public.repair_centers USING GIST (ST_MakePoint(longitude, latitude));

-- ===========================================
-- Quote Requests Table
-- ===========================================
CREATE TABLE IF NOT EXISTS public.quote_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    assessment_id UUID REFERENCES public.assessments(id) ON DELETE CASCADE NOT NULL,
    repair_center_id UUID REFERENCES public.repair_centers(id) ON DELETE CASCADE NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'viewed', 'quoted', 'accepted', 'declined')),
    message TEXT,
    quoted_amount DECIMAL(10, 2),
    notes TEXT,
    response_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies for quote_requests
ALTER TABLE public.quote_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own quote requests" ON public.quote_requests
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own quote requests" ON public.quote_requests
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own quote requests" ON public.quote_requests
    FOR UPDATE USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_quote_requests_user_id ON public.quote_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_quote_requests_assessment_id ON public.quote_requests(assessment_id);
CREATE INDEX IF NOT EXISTS idx_quote_requests_repair_center_id ON public.quote_requests(repair_center_id);

-- ===========================================
-- Report Emails Table (for tracking sent reports)
-- ===========================================
CREATE TABLE IF NOT EXISTS public.report_emails (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    assessment_id UUID REFERENCES public.assessments(id) ON DELETE CASCADE NOT NULL,
    recipient_email TEXT NOT NULL,
    recipient_type TEXT CHECK (recipient_type IN ('self', 'insurance', 'repair_center', 'other')),
    subject TEXT,
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    opened_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies for report_emails
ALTER TABLE public.report_emails ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own email records" ON public.report_emails
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own email records" ON public.report_emails
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Index
CREATE INDEX IF NOT EXISTS idx_report_emails_assessment_id ON public.report_emails(assessment_id);

-- ===========================================
-- Regional Pricing Table (Optional - for dynamic pricing updates)
-- ===========================================
CREATE TABLE IF NOT EXISTS public.regional_pricing (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    state_code TEXT UNIQUE NOT NULL,
    state_name TEXT NOT NULL,
    labor_rate_multiplier DECIMAL(4, 2) DEFAULT 1.00,
    parts_multiplier DECIMAL(4, 2) DEFAULT 1.00,
    base_labor_rate DECIMAL(6, 2),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Public read access for pricing
ALTER TABLE public.regional_pricing ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view pricing" ON public.regional_pricing
    FOR SELECT TO authenticated USING (TRUE);

-- ===========================================
-- Functions
-- ===========================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers
CREATE TRIGGER update_user_profiles_updated_at
    BEFORE UPDATE ON public.user_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_vehicles_updated_at
    BEFORE UPDATE ON public.vehicles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_assessments_updated_at
    BEFORE UPDATE ON public.assessments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_repair_centers_updated_at
    BEFORE UPDATE ON public.repair_centers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_quote_requests_updated_at
    BEFORE UPDATE ON public.quote_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.user_profiles (user_id, full_name)
    VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user signup
CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to delete current authenticated account and related data
CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS BOOLEAN AS $$
DECLARE
    current_user_id UUID;
BEGIN
    current_user_id := auth.uid();
    IF current_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    DELETE FROM auth.users WHERE id = current_user_id;
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===========================================
-- Views for Admin Dashboard
-- ===========================================

CREATE OR REPLACE VIEW public.admin_stats AS
SELECT
    (SELECT COUNT(*) FROM auth.users) as total_users,
    (SELECT COUNT(*) FROM public.assessments) as total_assessments,
    (SELECT COUNT(*) FROM public.assessments WHERE status = 'completed') as completed_assessments,
    (SELECT COUNT(*) FROM public.vehicles) as total_vehicles,
    (SELECT COALESCE(SUM(total_estimated_cost), 0) FROM public.assessments WHERE status = 'completed') as total_estimated_value,
    (SELECT COUNT(*) FROM public.assessments WHERE created_at > NOW() - INTERVAL '7 days') as assessments_this_week,
    (SELECT COUNT(*) FROM auth.users WHERE created_at > NOW() - INTERVAL '7 days') as new_users_this_week;

-- ===========================================
-- Storage Buckets (run in Supabase Dashboard > Storage)
-- ===========================================
-- Create bucket: vehicle-images
-- Public access: true
-- Allowed MIME types: image/jpeg, image/png, image/webp
-- Max file size: 10MB

-- Storage Policies (SQL version):
-- INSERT INTO storage.buckets (id, name, public) VALUES ('vehicle-images', 'vehicle-images', true);

-- CREATE POLICY "Users can upload vehicle images" ON storage.objects
--     FOR INSERT TO authenticated
--     WITH CHECK (bucket_id = 'vehicle-images' AND (storage.foldername(name))[1] = auth.uid()::text);

-- CREATE POLICY "Anyone can view vehicle images" ON storage.objects
--     FOR SELECT USING (bucket_id = 'vehicle-images');

-- CREATE POLICY "Users can delete own vehicle images" ON storage.objects
--     FOR DELETE TO authenticated
--     USING (bucket_id = 'vehicle-images' AND (storage.foldername(name))[1] = auth.uid()::text);
