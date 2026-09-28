CREATE TABLE public.ai_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid,
  product_name text NOT NULL,
  date_from date,
  date_to date,
  deviations_count integer NOT NULL DEFAULT 0,
  result text NOT NULL,
  analyzed_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.ai_analyses TO authenticated;
GRANT ALL ON public.ai_analyses TO service_role;
ALTER TABLE public.ai_analyses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated read ai_analyses" ON public.ai_analyses FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated insert ai_analyses" ON public.ai_analyses FOR INSERT TO authenticated WITH CHECK (length(result) > 0);
CREATE POLICY "Admins delete ai_analyses" ON public.ai_analyses FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));