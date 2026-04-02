
CREATE TABLE public.production_archive (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  production_date DATE NOT NULL,
  shift TEXT NOT NULL CHECK (shift IN ('صباحي', 'مسائي')),
  product_name TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.production_archive ENABLE ROW LEVEL SECURITY;

-- Everyone can read
CREATE POLICY "Anyone can read production_archive"
ON public.production_archive
FOR SELECT
USING (true);

-- Only service role can insert/update/delete (no public policies for write)
