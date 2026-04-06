
-- Add 'supervisor' to the app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'supervisor';

-- Create team_members table for shared-login users
CREATE TABLE public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  role public.app_role NOT NULL DEFAULT 'engineer',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read team_members"
  ON public.team_members FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "Authenticated can insert team_members"
  ON public.team_members FOR INSERT
  TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated can update team_members"
  ON public.team_members FOR UPDATE
  TO authenticated USING (true);

CREATE POLICY "Authenticated can delete team_members"
  ON public.team_members FOR DELETE
  TO authenticated USING (true);

-- Create member_sessions table for login/logout tracking
CREATE TABLE public.member_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.team_members(id) ON DELETE CASCADE,
  login_at timestamptz NOT NULL DEFAULT now(),
  logout_at timestamptz
);

ALTER TABLE public.member_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read member_sessions"
  ON public.member_sessions FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "Authenticated can insert member_sessions"
  ON public.member_sessions FOR INSERT
  TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated can update member_sessions"
  ON public.member_sessions FOR UPDATE
  TO authenticated USING (true);
