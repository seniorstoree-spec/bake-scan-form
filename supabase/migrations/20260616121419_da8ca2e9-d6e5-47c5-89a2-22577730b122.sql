
-- 1. team_members: remove anon SELECT (closes critical plaintext password exposure to internet)
DROP POLICY IF EXISTS "Public can read for login" ON public.team_members;

-- 2. products: replace anon writes with authenticated-only
DROP POLICY IF EXISTS "Anyone can delete products" ON public.products;
DROP POLICY IF EXISTS "Anyone can insert products" ON public.products;
DROP POLICY IF EXISTS "Anyone can update products" ON public.products;

CREATE POLICY "Authenticated can insert products" ON public.products
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update products" ON public.products
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated can delete products" ON public.products
  FOR DELETE TO authenticated USING (true);

-- 3. stages: replace public writes with authenticated-only
DROP POLICY IF EXISTS "Allow all delete stages" ON public.stages;
DROP POLICY IF EXISTS "Allow all insert stages" ON public.stages;
DROP POLICY IF EXISTS "Allow all update stages" ON public.stages;

CREATE POLICY "Authenticated can insert stages" ON public.stages
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update stages" ON public.stages
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated can delete stages" ON public.stages
  FOR DELETE TO authenticated USING (true);

-- 4. product_stages: replace public writes with authenticated-only
DROP POLICY IF EXISTS "Allow all delete product_stages" ON public.product_stages;
DROP POLICY IF EXISTS "Allow all insert product_stages" ON public.product_stages;
DROP POLICY IF EXISTS "Allow all update product_stages" ON public.product_stages;

CREATE POLICY "Authenticated can insert product_stages" ON public.product_stages
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update product_stages" ON public.product_stages
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated can delete product_stages" ON public.product_stages
  FOR DELETE TO authenticated USING (true);

-- 5. production_archive: tighten writes to authenticated
DROP POLICY IF EXISTS "Anyone can insert production_archive" ON public.production_archive;
DROP POLICY IF EXISTS "Authenticated can update production_archive" ON public.production_archive;

CREATE POLICY "Authenticated can insert production_archive" ON public.production_archive
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update production_archive" ON public.production_archive
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- 6. profiles: remove anonymous read access (still readable by authenticated)
DROP POLICY IF EXISTS "Anyone can view profiles" ON public.profiles;
CREATE POLICY "Authenticated can view profiles" ON public.profiles
  FOR SELECT TO authenticated USING (true);

-- 7. password_reset_requests: keep anon INSERT (forgot-password form) but require non-null name
DROP POLICY IF EXISTS "Anyone can create a reset request" ON public.password_reset_requests;
CREATE POLICY "Anyone can create a reset request" ON public.password_reset_requests
  FOR INSERT TO anon, authenticated WITH CHECK (member_name IS NOT NULL AND length(member_name) > 0);

-- 8. Revoke EXECUTE on internal trigger/helper functions from anon and authenticated
REVOKE EXECUTE ON FUNCTION public.protect_developer_member() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon, PUBLIC;
-- has_role stays callable by authenticated since it's referenced by RLS policies via auth context;
-- but explicit grant to authenticated only (not anon)
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;

-- 9. Realtime: require authenticated to subscribe to broadcast channels
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables
             WHERE table_schema='realtime' AND table_name='messages') THEN
    EXECUTE 'ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS "Authenticated can receive broadcasts" ON realtime.messages';
    EXECUTE $p$CREATE POLICY "Authenticated can receive broadcasts" ON realtime.messages
              FOR SELECT TO authenticated USING (true)$p$;
    EXECUTE 'DROP POLICY IF EXISTS "Authenticated can send broadcasts" ON realtime.messages';
    EXECUTE $p$CREATE POLICY "Authenticated can send broadcasts" ON realtime.messages
              FOR INSERT TO authenticated WITH CHECK (true)$p$;
  END IF;
END$$;
