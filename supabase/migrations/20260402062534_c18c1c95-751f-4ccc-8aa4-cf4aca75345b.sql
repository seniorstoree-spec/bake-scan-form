CREATE POLICY "Anyone can insert production_archive"
ON public.production_archive
FOR INSERT
TO public
WITH CHECK (true);