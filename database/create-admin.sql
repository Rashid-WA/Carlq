-- =========================================================
-- CarIQ Admin User Setup
-- =========================================================
-- Run this in Supabase SQL Editor after creating the admin user
-- 
-- ADMIN CREDENTIALS (use these to sign up in the app):
-- Email: admin@cariq.app
-- Password: CarIQ@Admin2026!
--
-- STEPS:
-- 1. First, sign up with the credentials above using the app's signup screen
-- 2. Then run the SQL below to grant admin privileges
-- =========================================================

-- Function to make a user admin by email
CREATE OR REPLACE FUNCTION make_user_admin(user_email TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    target_user_id UUID;
BEGIN
    -- Find user ID from auth.users
    SELECT id INTO target_user_id
    FROM auth.users
    WHERE email = user_email;
    
    IF target_user_id IS NULL THEN
        RAISE EXCEPTION 'User with email % not found', user_email;
    END IF;
    
    -- Update or insert user_profiles with admin status
    INSERT INTO public.user_profiles (user_id, is_admin, full_name)
    VALUES (target_user_id, TRUE, 'Admin User')
    ON CONFLICT (user_id) 
    DO UPDATE SET is_admin = TRUE, updated_at = NOW();
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =========================================================
-- Run this after the admin user has signed up:
-- =========================================================

-- Grant admin privileges to admin@cariq.app
SELECT make_user_admin('admin@cariq.app');

-- =========================================================
-- To make any other user an admin, run:
-- SELECT make_user_admin('user@example.com');
-- =========================================================

-- =========================================================
-- Admin RLS Policies (allow admins to view all data)
-- =========================================================

-- Admins can view all user profiles
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'user_profiles' 
        AND policyname = 'Admins can view all profiles'
    ) THEN
        CREATE POLICY "Admins can view all profiles" ON public.user_profiles
            FOR SELECT USING (
                EXISTS (
                    SELECT 1 FROM public.user_profiles up
                    WHERE up.user_id = auth.uid() 
                    AND up.is_admin = TRUE
                )
            );
    END IF;
END $$;

-- Admins can view all vehicles  
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'vehicles' 
        AND policyname = 'Admins can view all vehicles'
    ) THEN
        CREATE POLICY "Admins can view all vehicles" ON public.vehicles
            FOR SELECT USING (
                EXISTS (
                    SELECT 1 FROM public.user_profiles up
                    WHERE up.user_id = auth.uid() 
                    AND up.is_admin = TRUE
                )
            );
    END IF;
END $$;

-- Grant admins permission to update user profiles (for admin management)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'user_profiles' 
        AND policyname = 'Admins can update all profiles'
    ) THEN
        CREATE POLICY "Admins can update all profiles" ON public.user_profiles
            FOR UPDATE USING (
                EXISTS (
                    SELECT 1 FROM public.user_profiles up
                    WHERE up.user_id = auth.uid() 
                    AND up.is_admin = TRUE
                )
            );
    END IF;
END $$;

-- =========================================================
-- Quick check: View all admin users
-- =========================================================
-- SELECT u.email, p.is_admin, p.full_name 
-- FROM auth.users u
-- JOIN public.user_profiles p ON u.id = p.user_id
-- WHERE p.is_admin = TRUE;
