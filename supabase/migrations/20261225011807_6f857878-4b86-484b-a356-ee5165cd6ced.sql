CREATE TABLE public.credit_campaigns (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, credits integer NOT NULL,
 starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL, ambassador_id uuid REFERENCES public.affiliate_accounts(user_id),
 is_active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.credit_campaigns TO authenticated;
GRANT ALL ON public.credit_campaigns TO service_role;
ALTER TABLE public.credit_campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY campaign_admin ON public.credit_campaigns FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE INDEX credit_campaign_ambassador_idx ON public.credit_campaigns(ambassador_id);
CREATE INDEX credit_campaign_window_idx ON public.credit_campaigns(ends_at, starts_at) WHERE is_active;
CREATE TABLE public.user_campaign_credits (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 campaign_id uuid NOT NULL REFERENCES public.credit_campaigns(id), remaining integer NOT NULL,
 expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,campaign_id)
);
GRANT SELECT ON public.user_campaign_credits TO authenticated;
GRANT ALL ON public.user_campaign_credits TO service_role;
ALTER TABLE public.user_campaign_credits ENABLE ROW LEVEL SECURITY;
CREATE POLICY campaign_balance_owner ON public.user_campaign_credits FOR SELECT TO authenticated USING (user_id=auth.uid() OR public.is_admin(auth.uid()));
CREATE INDEX user_campaign_credits_campaign_idx ON public.user_campaign_credits(campaign_id);
CREATE INDEX user_campaign_credits_owner_expiry_idx ON public.user_campaign_credits(user_id,expires_at);
CREATE TABLE public.campaign_credit_reservations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), balance_id uuid NOT NULL REFERENCES public.user_campaign_credits(id),
 status text NOT NULL DEFAULT 'reserved', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.campaign_credit_reservations TO service_role;
ALTER TABLE public.campaign_credit_reservations ENABLE ROW LEVEL SECURITY;
CREATE INDEX campaign_credit_reservation_balance_idx ON public.campaign_credit_reservations(balance_id);
CREATE FUNCTION public.validate_credit_campaign() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.credits<1 OR length(btrim(NEW.name))=0 OR NEW.ends_at<=NEW.starts_at THEN RAISE EXCEPTION 'Informe nome, créditos positivos e término posterior ao início.'; END IF;
 IF TG_OP='UPDATE' AND (NEW.credits IS DISTINCT FROM OLD.credits OR NEW.starts_at IS DISTINCT FROM OLD.starts_at OR NEW.ends_at IS DISTINCT FROM OLD.ends_at OR NEW.ambassador_id IS DISTINCT FROM OLD.ambassador_id) THEN RAISE EXCEPTION 'Crie outra campanha para alterar créditos, público ou prazo.'; END IF;
 NEW.updated_at=now(); RETURN NEW;
END $$;
CREATE TRIGGER validate_credit_campaign BEFORE INSERT OR UPDATE ON public.credit_campaigns FOR EACH ROW EXECUTE FUNCTION public.validate_credit_campaign();
CREATE FUNCTION public._grant_campaign_credits(p_user_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 INSERT INTO public.user_campaign_credits(user_id,campaign_id,remaining,expires_at)
 SELECT p_user_id,c.id,c.credits,c.ends_at FROM public.credit_campaigns c
 WHERE c.is_active AND c.starts_at<=now() AND c.ends_at>now()
 AND (c.ambassador_id IS NULL OR EXISTS(SELECT 1 FROM public.affiliate_referrals r WHERE r.referred_id=p_user_id AND r.ambassador_id=c.ambassador_id))
 ON CONFLICT(user_id,campaign_id) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public._grant_campaign_credits(uuid) FROM PUBLIC, anon, authenticated;
CREATE FUNCTION public.my_campaign_credits() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Faça login.'; END IF;
 PERFORM public._grant_campaign_credits(auth.uid());
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',b.id,'name',c.name,'remaining',b.remaining,'expires_at',b.expires_at) ORDER BY b.expires_at,b.id),'[]'::jsonb) INTO result
 FROM public.user_campaign_credits b JOIN public.credit_campaigns c ON c.id=b.campaign_id
 WHERE b.user_id=auth.uid() AND b.remaining>0 AND b.expires_at>now() AND c.is_active AND c.starts_at<=now() AND c.ends_at>now();
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.my_campaign_credits() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_campaign_credits() TO authenticated;
CREATE FUNCTION public.reserve_campaign_credit(p_user_id uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE balance uuid; reservation uuid;
BEGIN
 PERFORM 1 FROM public.profiles WHERE id=p_user_id FOR UPDATE;
 PERFORM public._grant_campaign_credits(p_user_id);
 SELECT b.id INTO balance FROM public.user_campaign_credits b JOIN public.credit_campaigns c ON c.id=b.campaign_id
 WHERE b.user_id=p_user_id AND b.remaining>0 AND b.expires_at>now() AND c.is_active AND c.starts_at<=now() AND c.ends_at>now()
 ORDER BY b.expires_at,b.id LIMIT 1 FOR UPDATE OF b;
 IF balance IS NULL THEN RETURN NULL; END IF;
 UPDATE public.user_campaign_credits SET remaining=remaining-1,updated_at=now() WHERE id=balance;
 INSERT INTO public.campaign_credit_reservations(balance_id) VALUES(balance) RETURNING id INTO reservation;
 RETURN reservation;
END $$;
REVOKE ALL ON FUNCTION public.reserve_campaign_credit(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_campaign_credit(uuid) TO service_role;
CREATE FUNCTION public.settle_campaign_credit(p_reservation_id uuid,p_success boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE balance uuid;
BEGIN
 UPDATE public.campaign_credit_reservations SET status=CASE WHEN p_success THEN 'spent' ELSE 'refunded' END,updated_at=now()
 WHERE id=p_reservation_id AND status='reserved' RETURNING balance_id INTO balance;
 IF balance IS NOT NULL AND NOT p_success THEN UPDATE public.user_campaign_credits SET remaining=remaining+1,updated_at=now() WHERE id=balance; END IF;
END $$;
REVOKE ALL ON FUNCTION public.settle_campaign_credit(uuid,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_campaign_credit(uuid,boolean) TO service_role;
CREATE FUNCTION public.campaign_ambassador_by_code(p_code text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE result uuid;
BEGIN
 IF NOT public.is_admin(auth.uid()) THEN RAISE EXCEPTION 'Acesso restrito ao ADMIN.'; END IF;
 SELECT user_id INTO result FROM public.affiliate_accounts WHERE upper(referral_code)=upper(btrim(p_code));
 IF result IS NULL THEN RAISE EXCEPTION 'Código de embaixador não encontrado.'; END IF;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.campaign_ambassador_by_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.campaign_ambassador_by_code(text) TO authenticated;