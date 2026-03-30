
-- Create stages table for dynamic stage definitions
CREATE TABLE public.stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  label text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Insert default stages
INSERT INTO public.stages (name, label, sort_order) VALUES
  ('dough', 'عجين', 1),
  ('baking', 'تسوية', 2),
  ('final', 'فينش', 3);

-- Create product_stages junction table
CREATE TABLE public.product_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  stage_id uuid NOT NULL REFERENCES public.stages(id) ON DELETE CASCADE,
  min_weight numeric NOT NULL,
  max_weight numeric NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(product_id, stage_id)
);

-- Migrate existing data from product columns to product_stages
INSERT INTO public.product_stages (product_id, stage_id, min_weight, max_weight)
SELECT p.id, s.id, p.stage_dough_min, p.stage_dough_max
FROM public.products p, public.stages s
WHERE s.name = 'dough' AND p.stage_dough_min IS NOT NULL AND p.stage_dough_max IS NOT NULL;

INSERT INTO public.product_stages (product_id, stage_id, min_weight, max_weight)
SELECT p.id, s.id, p.stage_baking_min, p.stage_baking_max
FROM public.products p, public.stages s
WHERE s.name = 'baking' AND p.stage_baking_min IS NOT NULL AND p.stage_baking_max IS NOT NULL;

INSERT INTO public.product_stages (product_id, stage_id, min_weight, max_weight)
SELECT p.id, s.id, p.stage_final_min, p.stage_final_max
FROM public.products p, public.stages s
WHERE s.name = 'final' AND p.stage_final_min IS NOT NULL AND p.stage_final_max IS NOT NULL;

-- Enable RLS
ALTER TABLE public.stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_stages ENABLE ROW LEVEL SECURITY;

-- Allow public access (no auth system yet)
CREATE POLICY "Allow all read stages" ON public.stages FOR SELECT USING (true);
CREATE POLICY "Allow all insert stages" ON public.stages FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow all update stages" ON public.stages FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Allow all delete stages" ON public.stages FOR DELETE USING (true);

CREATE POLICY "Allow all read product_stages" ON public.product_stages FOR SELECT USING (true);
CREATE POLICY "Allow all insert product_stages" ON public.product_stages FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow all update product_stages" ON public.product_stages FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Allow all delete product_stages" ON public.product_stages FOR DELETE USING (true);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.stages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.product_stages;
