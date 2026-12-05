GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_offers TO authenticated;
GRANT ALL ON public.payment_offers TO service_role;
GRANT ALL ON public.payment_orders TO service_role;
DROP POLICY IF EXISTS payment_offers_read_active ON public.payment_offers;
DROP POLICY IF EXISTS payment_offers_admin_manage ON public.payment_offers;
CREATE POLICY payment_offers_admin_manage ON public.payment_offers FOR ALL TO authenticated
  USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));