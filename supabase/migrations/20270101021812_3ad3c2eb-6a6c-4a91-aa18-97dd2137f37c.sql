CREATE TABLE public.visit_reward_campaigns (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL, description text NOT NULL DEFAULT '', destination_url text NOT NULL,
 reward_dantes integer NOT NULL DEFAULT 5, min_seconds integer NOT NULL DEFAULT 15, recurrence_hours numeric NOT NULL DEFAULT 24,
 max_per_user integer, max_total integer, advertiser_authorized boolean NOT NULL DEFAULT false, active boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE ON public.visit_reward_campaigns TO authenticated; GRANT ALL ON public.visit_reward_campaigns TO service_role;
ALTER TABLE public.visit_reward_campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY campaign_read ON public.visit_reward_campaigns FOR SELECT TO authenticated USING ((active AND advertiser_authorized) OR public.is_admin());
CREATE POLICY campaign_insert ON public.visit_reward_campaigns FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY campaign_update ON public.visit_reward_campaigns FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE INDEX visit_campaigns_active_idx ON public.visit_reward_campaigns(active);
CREATE TABLE public.visit_reward_visits (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), campaign_id uuid NOT NULL REFERENCES public.visit_reward_campaigns(id), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 destination_url text NOT NULL, reward_dantes integer NOT NULL, started_at timestamptz NOT NULL DEFAULT now(), eligible_at timestamptz NOT NULL, expires_at timestamptz NOT NULL,
 claimed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.visit_reward_visits TO authenticated; GRANT ALL ON public.visit_reward_visits TO service_role;
ALTER TABLE public.visit_reward_visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY visit_read ON public.visit_reward_visits FOR SELECT TO authenticated USING (user_id=auth.uid() OR public.is_admin());
CREATE INDEX reward_visits_user_campaign_idx ON public.visit_reward_visits(user_id,campaign_id,claimed_at DESC);
CREATE INDEX reward_visits_campaign_idx ON public.visit_reward_visits(campaign_id,claimed_at);
CREATE TABLE public.monetag_settings (
 id boolean PRIMARY KEY DEFAULT true CHECK (id), enabled boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.monetag_settings TO anon,authenticated; GRANT UPDATE ON public.monetag_settings TO authenticated; GRANT ALL ON public.monetag_settings TO service_role;
ALTER TABLE public.monetag_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY monetag_read ON public.monetag_settings FOR SELECT TO anon,authenticated USING (true);
CREATE POLICY monetag_update ON public.monetag_settings FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
INSERT INTO public.monetag_settings(id,enabled) VALUES(true,true);
CREATE FUNCTION public.validate_visit_campaign() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
 IF length(trim(NEW.title))<1 OR length(NEW.title)>120 OR length(NEW.description)>1000 OR NEW.destination_url !~ '^https://[^[:space:]]+$' OR NEW.destination_url ~ '^https://[^/]*@' THEN RAISE EXCEPTION 'Título ou link inválido.'; END IF;
 IF NEW.reward_dantes NOT BETWEEN 1 AND 10000 OR NEW.min_seconds NOT BETWEEN 5 AND 3600 OR NEW.recurrence_hours < 0.1 OR NEW.recurrence_hours > 8760 OR (NEW.max_per_user IS NOT NULL AND NEW.max_per_user < 1) OR (NEW.max_total IS NOT NULL AND NEW.max_total < 1) THEN RAISE EXCEPTION 'Recompensa, tempo ou limites inválidos.'; END IF;
 IF NEW.active AND NOT NEW.advertiser_authorized THEN RAISE EXCEPTION 'Confirme a autorização do anunciante para visitas recompensadas.'; END IF;
 NEW.updated_at:=now(); RETURN NEW;
END $$;
CREATE TRIGGER validate_visit_campaign BEFORE INSERT OR UPDATE ON public.visit_reward_campaigns FOR EACH ROW EXECUTE FUNCTION public.validate_visit_campaign();
CREATE FUNCTION public.touch_visit_reward_row() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN NEW.updated_at:=now(); RETURN NEW; END $$;
CREATE TRIGGER touch_visit_reward BEFORE UPDATE ON public.visit_reward_visits FOR EACH ROW EXECUTE FUNCTION public.touch_visit_reward_row();
CREATE TRIGGER touch_monetag_settings BEFORE UPDATE ON public.monetag_settings FOR EACH ROW EXECUTE FUNCTION public.touch_visit_reward_row();
CREATE FUNCTION public.begin_reward_visit(p_campaign_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.visit_reward_campaigns%ROWTYPE; v public.visit_reward_visits%ROWTYPE; uid uuid:=auth.uid(); last_claim timestamptz; n bigint; total_n bigint;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Perfil não encontrado.'; END IF;
 SELECT * INTO c FROM public.visit_reward_campaigns WHERE id=p_campaign_id FOR UPDATE;
 IF NOT FOUND OR NOT c.active OR NOT c.advertiser_authorized THEN RETURN jsonb_build_object('ok',false,'error','inactive'); END IF;
 SELECT max(claimed_at),count(*) INTO last_claim,n FROM public.visit_reward_visits WHERE user_id=uid AND campaign_id=c.id AND claimed_at IS NOT NULL;
 IF last_claim IS NOT NULL AND last_claim+make_interval(secs=>(c.recurrence_hours*3600)::double precision)>now() THEN RETURN jsonb_build_object('ok',false,'error','cooldown'); END IF;
 IF c.max_per_user IS NOT NULL AND n>=c.max_per_user THEN RETURN jsonb_build_object('ok',false,'error','limit'); END IF;
 SELECT count(*) INTO total_n FROM public.visit_reward_visits WHERE campaign_id=c.id AND claimed_at IS NOT NULL;
 IF c.max_total IS NOT NULL AND total_n>=c.max_total THEN RETURN jsonb_build_object('ok',false,'error','limit'); END IF;
 SELECT * INTO v FROM public.visit_reward_visits WHERE user_id=uid AND campaign_id=c.id AND claimed_at IS NULL AND expires_at>now() ORDER BY started_at DESC LIMIT 1;
 IF v.id IS NULL THEN INSERT INTO public.visit_reward_visits(campaign_id,user_id,destination_url,reward_dantes,eligible_at,expires_at) VALUES(c.id,uid,c.destination_url,c.reward_dantes,now()+make_interval(secs=>c.min_seconds),now()+interval '24 hours') RETURNING * INTO v; END IF;
 RETURN jsonb_build_object('ok',true,'visit',to_jsonb(v));
END $$;
REVOKE ALL ON FUNCTION public.begin_reward_visit(uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.begin_reward_visit(uuid) TO authenticated;
CREATE FUNCTION public.claim_reward_visit(p_visit_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.visit_reward_campaigns%ROWTYPE; v public.visit_reward_visits%ROWTYPE; uid uuid:=auth.uid(); last_claim timestamptz; n bigint; total_n bigint;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
 PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Perfil não encontrado.'; END IF;
 SELECT * INTO v FROM public.visit_reward_visits WHERE id=p_visit_id AND user_id=uid;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','not_found'); END IF;
 SELECT * INTO c FROM public.visit_reward_campaigns WHERE id=v.campaign_id FOR UPDATE;
 SELECT * INTO v FROM public.visit_reward_visits WHERE id=p_visit_id FOR UPDATE;
 IF v.claimed_at IS NOT NULL THEN RETURN jsonb_build_object('ok',true,'already_claimed',true,'reward_dantes',v.reward_dantes); END IF;
 IF NOT c.active OR NOT c.advertiser_authorized THEN RETURN jsonb_build_object('ok',false,'error','inactive'); END IF;
 IF v.expires_at<=now() THEN RETURN jsonb_build_object('ok',false,'error','expired'); END IF;
 IF v.eligible_at>now() THEN RETURN jsonb_build_object('ok',false,'error','too_early'); END IF;
 SELECT max(claimed_at),count(*) INTO last_claim,n FROM public.visit_reward_visits WHERE user_id=uid AND campaign_id=c.id AND claimed_at IS NOT NULL;
 IF last_claim IS NOT NULL AND last_claim+make_interval(secs=>(c.recurrence_hours*3600)::double precision)>now() THEN RETURN jsonb_build_object('ok',false,'error','cooldown'); END IF;
 IF c.max_per_user IS NOT NULL AND n>=c.max_per_user THEN RETURN jsonb_build_object('ok',false,'error','limit'); END IF;
 SELECT count(*) INTO total_n FROM public.visit_reward_visits WHERE campaign_id=c.id AND claimed_at IS NOT NULL;
 IF c.max_total IS NOT NULL AND total_n>=c.max_total THEN RETURN jsonb_build_object('ok',false,'error','limit'); END IF;
 UPDATE public.visit_reward_visits SET claimed_at=now() WHERE id=v.id;
 UPDATE public.profiles SET points=coalesce(points,0)+v.reward_dantes WHERE id=uid;
 RETURN jsonb_build_object('ok',true,'already_claimed',false,'reward_dantes',v.reward_dantes);
END $$;
REVOKE ALL ON FUNCTION public.claim_reward_visit(uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.claim_reward_visit(uuid) TO authenticated;