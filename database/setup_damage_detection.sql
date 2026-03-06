-- ============================================================================
-- CarIQ App — Database Schema for Damage Detection
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor)
-- ============================================================================

-- 1. Storage bucket for vehicle images
INSERT INTO storage.buckets (id, name, public)
VALUES ('vehicle-images', 'vehicle-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for vehicle-images bucket
DO $$
BEGIN
    -- Allow authenticated users to upload to their own folder
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE policyname = 'Users can upload vehicle images'
    ) THEN
        CREATE POLICY "Users can upload vehicle images" ON storage.objects
            FOR INSERT TO authenticated
            WITH CHECK (bucket_id = 'vehicle-images' AND (storage.foldername(name))[1] = auth.uid()::text);
    END IF;

    -- Allow anyone to view vehicle images (public bucket)
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can view vehicle images'
    ) THEN
        CREATE POLICY "Anyone can view vehicle images" ON storage.objects
            FOR SELECT USING (bucket_id = 'vehicle-images');
    END IF;

    -- Allow users to delete their own images
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE policyname = 'Users can delete own vehicle images'
    ) THEN
        CREATE POLICY "Users can delete own vehicle images" ON storage.objects
            FOR DELETE TO authenticated
            USING (bucket_id = 'vehicle-images' AND (storage.foldername(name))[1] = auth.uid()::text);
    END IF;
END $$;

-- 2. Ensure assessments table has all required columns
DO $$
BEGIN
    -- Add ai_response column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'assessments' AND column_name = 'ai_response'
    ) THEN
        ALTER TABLE public.assessments ADD COLUMN ai_response jsonb;
    END IF;

    -- Add parts_cost column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'assessments' AND column_name = 'parts_cost'
    ) THEN
        ALTER TABLE public.assessments ADD COLUMN parts_cost numeric DEFAULT 0;
    END IF;

    -- Add labor_cost column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'assessments' AND column_name = 'labor_cost'
    ) THEN
        ALTER TABLE public.assessments ADD COLUMN labor_cost numeric DEFAULT 0;
    END IF;

    -- Add location_multiplier column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'assessments' AND column_name = 'location_multiplier'
    ) THEN
        ALTER TABLE public.assessments ADD COLUMN location_multiplier numeric DEFAULT 1.0;
    END IF;

    -- Add region_code column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'assessments' AND column_name = 'region_code'
    ) THEN
        ALTER TABLE public.assessments ADD COLUMN region_code text;
    END IF;
END $$;

-- 3. Ensure damage_items table has all required columns
DO $$
BEGIN
    -- Add parts_cost column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'damage_items' AND column_name = 'parts_cost'
    ) THEN
        ALTER TABLE public.damage_items ADD COLUMN parts_cost numeric DEFAULT 0;
    END IF;

    -- Add labor_cost column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'damage_items' AND column_name = 'labor_cost'
    ) THEN
        ALTER TABLE public.damage_items ADD COLUMN labor_cost numeric DEFAULT 0;
    END IF;

    -- Add damage_type column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'damage_items' AND column_name = 'damage_type'
    ) THEN
        ALTER TABLE public.damage_items ADD COLUMN damage_type text DEFAULT 'structural';
    END IF;

    -- Add severity column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'damage_items' AND column_name = 'severity'
    ) THEN
        ALTER TABLE public.damage_items ADD COLUMN severity text DEFAULT 'moderate';
    END IF;
END $$;

-- Done! You should see "Success. No rows returned" if everything ran correctly.
