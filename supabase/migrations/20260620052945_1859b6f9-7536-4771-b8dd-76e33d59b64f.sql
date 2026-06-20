
-- Restrict public read access to operational data: only authenticated users
DROP POLICY IF EXISTS "Anyone can read production_archive" ON public.production_archive;
CREATE POLICY "Authenticated can read production_archive" ON public.production_archive FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Products are readable by everyone" ON public.products;
CREATE POLICY "Authenticated can read products" ON public.products FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow all read stages" ON public.stages;
CREATE POLICY "Authenticated can read stages" ON public.stages FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow all read product_stages" ON public.product_stages;
CREATE POLICY "Authenticated can read product_stages" ON public.product_stages FOR SELECT TO authenticated USING (true);

REVOKE SELECT ON public.production_archive, public.products, public.stages, public.product_stages FROM anon;
