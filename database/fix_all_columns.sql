-- ============================================================================
-- CarIQ App — Complete Fix for Missing Database Columns
-- Run this in your Supabase SQL Editor to add ALL missing columns
-- Safe to run multiple times (uses IF NOT EXISTS / exception handling)
-- ============================================================================

-- ─── ASSESSMENTS TABLE: Add all missing columns ─────────────────────────────
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS total_estimated_cost DECIMAL(10, 2);
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS parts_cost DECIMAL(10, 2);
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS labor_cost DECIMAL(10, 2);
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS labor_hours DECIMAL(10, 2);
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS location_multiplier DECIMAL(10, 4);
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS region_code TEXT;
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS confidence_score DECIMAL(3, 2);
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS ai_response JSONB;
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS location TEXT;
ALTER TABLE public.assessments ADD COLUMN IF NOT EXISTS notes TEXT;

-- ─── DAMAGE_ITEMS TABLE: Add all missing columns ────────────────────────────
ALTER TABLE public.damage_items ADD COLUMN IF NOT EXISTS part_name TEXT;
ALTER TABLE public.damage_items ADD COLUMN IF NOT EXISTS damage_type TEXT;
ALTER TABLE public.damage_items ADD COLUMN IF NOT EXISTS severity TEXT;
ALTER TABLE public.damage_items ADD COLUMN IF NOT EXISTS confidence_score DECIMAL(5, 4);
ALTER TABLE public.damage_items ADD COLUMN IF NOT EXISTS estimated_cost DECIMAL(10, 2) DEFAULT 0;
ALTER TABLE public.damage_items ADD COLUMN IF NOT EXISTS parts_cost DECIMAL(10, 2) DEFAULT 0;
ALTER TABLE public.damage_items ADD COLUMN IF NOT EXISTS labor_cost DECIMAL(10, 2) DEFAULT 0;
ALTER TABLE public.damage_items ADD COLUMN IF NOT EXISTS labor_hours DECIMAL(10, 2);
ALTER TABLE public.damage_items ADD COLUMN IF NOT EXISTS part_price DECIMAL(10, 2);
ALTER TABLE public.damage_items ADD COLUMN IF NOT EXISTS bounding_box JSONB;
ALTER TABLE public.damage_items ADD COLUMN IF NOT EXISTS repair_method TEXT;
ALTER TABLE public.damage_items ADD COLUMN IF NOT EXISTS notes TEXT;

-- ─── STORAGE BUCKET ─────────────────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public)
VALUES ('vehicle-images', 'vehicle-images', true)
ON CONFLICT (id) DO NOTHING;

-- Done! All columns should now exist.
SELECT 'SUCCESS: All columns added!' AS result;
