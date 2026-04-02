
ALTER TABLE public.production_archive
ADD COLUMN engineer text,
ADD COLUMN stage text,
ADD COLUMN readings jsonb,
ADD COLUMN average numeric,
ADD COLUMN min_value numeric,
ADD COLUMN max_value numeric,
ADD COLUMN out_of_range integer DEFAULT 0;
