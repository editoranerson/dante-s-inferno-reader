DROP FUNCTION public.my_campaign_credits();
CREATE FUNCTION public.get_campaign_credits(p_user_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb;
BEGIN
 PERFORM public._grant_campaign_credits(p_user_id);
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',b.id,'name',c.name,'remaining',b.remaining,'expires_at',b.expires_at) ORDER BY b.expires_at,b.id),'[]'::jsonb) INTO result
 FROM public.user_campaign_credits b JOIN public.credit_campaigns c ON c.id=b.campaign_id
 WHERE b.user_id=p_user_id AND b.remaining>0 AND b.expires_at>now() AND c.is_active AND c.starts_at<=now() AND c.ends_at>now();
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.get_campaign_credits(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.get_campaign_credits(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.campaign_ambassador_by_code(p_code text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE result uuid;
BEGIN
 SELECT user_id INTO result FROM public.affiliate_accounts WHERE upper(referral_code)=upper(btrim(p_code));
 IF result IS NULL THEN RAISE EXCEPTION 'Código de embaixador não encontrado.'; END IF;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.campaign_ambassador_by_code(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.campaign_ambassador_by_code(text) TO service_role;
CREATE POLICY reservation_service ON public.campaign_credit_reservations FOR ALL TO service_role USING(true) WITH CHECK(true);
ALTER POLICY campaign_admin ON public.credit_campaigns USING ((SELECT public.is_admin(auth.uid()))) WITH CHECK ((SELECT public.is_admin(auth.uid())));
ALTER POLICY campaign_balance_owner ON public.user_campaign_credits USING (user_id=(SELECT auth.uid()) OR (SELECT public.is_admin(auth.uid())));