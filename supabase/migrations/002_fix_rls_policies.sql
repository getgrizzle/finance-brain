-- Migration: Fix RLS policies to allow anon access
-- The original policies required auth.role() = 'authenticated', but the app
-- uses the Supabase anon key (no auth flow yet), so all requests were blocked.

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY[
      'people', 'clients', 'projects', 'monthly_revenue',
      'time_entries', 'freelancer_costs', 'fixed_costs',
      'exchange_rates', 'monthly_snapshots', 'clickup_sync_log'
    ])
  LOOP
    -- Drop the old restrictive policy
    EXECUTE format('DROP POLICY IF EXISTS "Authenticated users can do everything" ON %I', tbl);
    -- Create the new permissive policy
    EXECUTE format('DROP POLICY IF EXISTS "Allow full access" ON %I', tbl);
    EXECUTE format('CREATE POLICY "Allow full access" ON %I FOR ALL USING (true) WITH CHECK (true)', tbl);
  END LOOP;
END $$;
