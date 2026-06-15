
-- 1. Add password columns
ALTER TABLE public.team_members
  ADD COLUMN IF NOT EXISTS password text NOT NULL DEFAULT 'qc_4321',
  ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT true;

-- Mark Islam Mohamed as developer (no password change needed for him)
UPDATE public.team_members SET must_change_password = false WHERE name IN ('اسلام محمد','إسلام محمد','Eslam Mohamed','Islam Mohamed');

-- 2. Password reset requests table
CREATE TABLE IF NOT EXISTS public.password_reset_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_name text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.password_reset_requests TO authenticated;
GRANT SELECT, INSERT ON public.password_reset_requests TO anon;
GRANT ALL ON public.password_reset_requests TO service_role;

ALTER TABLE public.password_reset_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can create a reset request"
  ON public.password_reset_requests FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated can read reset requests"
  ON public.password_reset_requests FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated can update reset requests"
  ON public.password_reset_requests FOR UPDATE
  TO authenticated
  USING (true);

-- 3. Allow anon to read team_members for login by name (only used by login flow).
--    Existing policies remain; add a permissive SELECT for anon so the login page can verify name+password
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='team_members' AND policyname='Public can read for login') THEN
    CREATE POLICY "Public can read for login"
      ON public.team_members FOR SELECT
      TO anon, authenticated
      USING (true);
  END IF;
END $$;

GRANT SELECT ON public.team_members TO anon;

-- 4. Protect developer from role change / deletion via trigger
CREATE OR REPLACE FUNCTION public.protect_developer_member()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  dev_names text[] := ARRAY['اسلام محمد','إسلام محمد','Eslam Mohamed','Islam Mohamed'];
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.name = ANY(dev_names) THEN
      RAISE EXCEPTION 'لا يمكن حذف حساب المطور';
    END IF;
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.name = ANY(dev_names) AND NEW.role <> OLD.role THEN
      RAISE EXCEPTION 'لا يمكن تغيير دور المطور';
    END IF;
    RETURN NEW;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_developer_member ON public.team_members;
CREATE TRIGGER trg_protect_developer_member
BEFORE UPDATE OR DELETE ON public.team_members
FOR EACH ROW EXECUTE FUNCTION public.protect_developer_member();

-- Make sure developer exists as admin
INSERT INTO public.team_members (name, role, password, must_change_password)
SELECT 'اسلام محمد', 'admin'::app_role, 'qc_4321', false
WHERE NOT EXISTS (
  SELECT 1 FROM public.team_members WHERE name IN ('اسلام محمد','إسلام محمد','Eslam Mohamed','Islam Mohamed')
);
