-- Alter existing table to change the default pricing_state for new users
ALTER TABLE public.user_profiles
ALTER COLUMN pricing_state SET DEFAULT 'MH';

-- Update all existing users who have the old US default (CA) to the new Indian default (MH)
UPDATE public.user_profiles
SET pricing_state = 'MH'
WHERE pricing_state = 'CA';

SELECT 'SUCCESS: Updated default pricing_state to MH and migrated existing users' as result;
