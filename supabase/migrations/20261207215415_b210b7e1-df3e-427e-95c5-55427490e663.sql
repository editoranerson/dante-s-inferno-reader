CREATE TABLE public.daily_checkin_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  chest_item_count integer NOT NULL DEFAULT 2 CHECK (chest_item_count >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_checkin_configs TO authenticated;
GRANT SELECT ON public.daily_checkin_configs TO anon;
GRANT ALL ON public.daily_checkin_configs TO service_role;
ALTER TABLE public.daily_checkin_configs ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX daily_checkin_one_general ON public.daily_checkin_configs ((user_id IS NULL)) WHERE user_id IS NULL;
CREATE POLICY "Public general checkin config" ON public.daily_checkin_configs FOR SELECT USING (user_id IS NULL);
CREATE POLICY "Users read own checkin config" ON public.daily_checkin_configs FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Admins insert checkin configs" ON public.daily_checkin_configs FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins update checkin configs" ON public.daily_checkin_configs FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins delete custom checkin configs" ON public.daily_checkin_configs FOR DELETE TO authenticated USING (public.is_admin() AND user_id IS NOT NULL);
CREATE TRIGGER update_daily_checkin_configs_updated_at BEFORE UPDATE ON public.daily_checkin_configs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.daily_checkin_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  config_id uuid NOT NULL REFERENCES public.daily_checkin_configs(id) ON DELETE CASCADE,
  day_number integer NOT NULL CHECK (day_number BETWEEN 1 AND 6),
  dantes_amount integer NOT NULL DEFAULT 0 CHECK (dantes_amount >= 0),
  credits_amount integer NOT NULL DEFAULT 0 CHECK (credits_amount >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (config_id, day_number),
  CHECK (dantes_amount > 0 OR credits_amount > 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_checkin_days TO authenticated;
GRANT SELECT ON public.daily_checkin_days TO anon;
GRANT ALL ON public.daily_checkin_days TO service_role;
ALTER TABLE public.daily_checkin_days ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read accessible checkin days" ON public.daily_checkin_days FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.daily_checkin_configs c WHERE c.id = config_id AND (c.user_id IS NULL OR c.user_id = auth.uid() OR public.is_admin()))
);
CREATE POLICY "Admins insert checkin days" ON public.daily_checkin_days FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins update checkin days" ON public.daily_checkin_days FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins delete checkin days" ON public.daily_checkin_days FOR DELETE TO authenticated USING (public.is_admin());
CREATE TRIGGER update_daily_checkin_days_updated_at BEFORE UPDATE ON public.daily_checkin_days FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.daily_checkin_chest_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  config_id uuid NOT NULL REFERENCES public.daily_checkin_configs(id) ON DELETE CASCADE,
  reward_type text NOT NULL CHECK (reward_type IN ('dantes','credits','card','pack','wallpaper','plan')),
  reference_id uuid,
  plan text CHECK (plan IS NULL OR plan IN ('dante_plus','dante_premium','dante_premium_plus')),
  min_amount integer NOT NULL DEFAULT 1 CHECK (min_amount >= 1),
  max_amount integer NOT NULL DEFAULT 1 CHECK (max_amount >= min_amount),
  weight integer NOT NULL DEFAULT 10 CHECK (weight BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_checkin_chest_items TO authenticated;
GRANT SELECT ON public.daily_checkin_chest_items TO anon;
GRANT ALL ON public.daily_checkin_chest_items TO service_role;
ALTER TABLE public.daily_checkin_chest_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read accessible chest items" ON public.daily_checkin_chest_items FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.daily_checkin_configs c WHERE c.id = config_id AND (c.user_id IS NULL OR c.user_id = auth.uid() OR public.is_admin()))
);
CREATE POLICY "Admins insert chest items" ON public.daily_checkin_chest_items FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins update chest items" ON public.daily_checkin_chest_items FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins delete chest items" ON public.daily_checkin_chest_items FOR DELETE TO authenticated USING (public.is_admin());
CREATE TRIGGER update_daily_checkin_chest_items_updated_at BEFORE UPDATE ON public.daily_checkin_chest_items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.daily_checkin_state (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  last_day integer NOT NULL DEFAULT 0 CHECK (last_day BETWEEN 0 AND 7),
  last_claim_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.daily_checkin_state TO authenticated;
GRANT ALL ON public.daily_checkin_state TO service_role;
ALTER TABLE public.daily_checkin_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own checkin state" ON public.daily_checkin_state FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin());
CREATE TRIGGER update_daily_checkin_state_updated_at BEFORE UPDATE ON public.daily_checkin_state FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.daily_checkin_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  claim_date date NOT NULL,
  day_number integer NOT NULL CHECK (day_number BETWEEN 1 AND 7),
  rewards jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, claim_date)
);
GRANT SELECT ON public.daily_checkin_claims TO authenticated;
GRANT ALL ON public.daily_checkin_claims TO service_role;
ALTER TABLE public.daily_checkin_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own checkin claims" ON public.daily_checkin_claims FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin());

CREATE OR REPLACE FUNCTION public.validate_daily_checkin_chest_item()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.reward_type IN ('dantes','credits') THEN
    IF NEW.reference_id IS NOT NULL OR NEW.plan IS NOT NULL THEN
      RAISE EXCEPTION 'Moedas não podem referenciar cartas, packs, fundos ou planos.';
    END IF;
  ELSIF NEW.reward_type IN ('card','pack','wallpaper') THEN
    IF NEW.reference_id IS NULL OR NEW.plan IS NOT NULL OR NEW.min_amount <> 1 OR NEW.max_amount <> 1 THEN
      RAISE EXCEPTION 'Este prêmio exige uma referência e quantidade igual a 1.';
    END IF;
    IF NEW.reward_type = 'card' AND NOT EXISTS (SELECT 1 FROM public.cards WHERE id = NEW.reference_id) THEN
      RAISE EXCEPTION 'Carta não encontrada.';
    ELSIF NEW.reward_type = 'pack' AND NOT EXISTS (SELECT 1 FROM public.card_packs WHERE id = NEW.reference_id) THEN
      RAISE EXCEPTION 'Pack não encontrado.';
    ELSIF NEW.reward_type = 'wallpaper' AND NOT EXISTS (SELECT 1 FROM public.chat_wallpapers WHERE id = NEW.reference_id) THEN
      RAISE EXCEPTION 'Fundo de chat não encontrado.';
    END IF;
  ELSIF NEW.reward_type = 'plan' THEN
    IF NEW.plan IS NULL OR NEW.reference_id IS NOT NULL THEN
      RAISE EXCEPTION 'Informe um plano válido para o prêmio de dias VIP.';
    END IF;
  ELSE
    RAISE EXCEPTION 'Tipo de recompensa não permitido no baú.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER validate_daily_checkin_chest_item BEFORE INSERT OR UPDATE ON public.daily_checkin_chest_items FOR EACH ROW EXECUTE FUNCTION public.validate_daily_checkin_chest_item();

INSERT INTO public.daily_checkin_configs (id, user_id, chest_item_count)
VALUES ('11111111-1111-4111-8111-111111111111', NULL, 2);
INSERT INTO public.daily_checkin_days (config_id, day_number, dantes_amount, credits_amount) VALUES
  ('11111111-1111-4111-8111-111111111111', 1, 10, 0),
  ('11111111-1111-4111-8111-111111111111', 2, 15, 0),
  ('11111111-1111-4111-8111-111111111111', 3, 20, 1),
  ('11111111-1111-4111-8111-111111111111', 4, 25, 0),
  ('11111111-1111-4111-8111-111111111111', 5, 30, 1),
  ('11111111-1111-4111-8111-111111111111', 6, 40, 2);
INSERT INTO public.daily_checkin_chest_items (config_id, reward_type, min_amount, max_amount, weight) VALUES
  ('11111111-1111-4111-8111-111111111111', 'dantes', 30, 80, 70),
  ('11111111-1111-4111-8111-111111111111', 'credits', 1, 5, 30);

CREATE OR REPLACE FUNCTION public.admin_clone_daily_checkin_config(p_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_general uuid;
  v_config uuid;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Apenas administradores.'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id) THEN RAISE EXCEPTION 'Usuário não encontrado.'; END IF;
  SELECT id INTO v_config FROM public.daily_checkin_configs WHERE user_id = p_user_id;
  IF v_config IS NOT NULL THEN RETURN v_config; END IF;
  SELECT id INTO v_general FROM public.daily_checkin_configs WHERE user_id IS NULL;
  IF v_general IS NULL THEN RAISE EXCEPTION 'Configuração geral não encontrada.'; END IF;
  INSERT INTO public.daily_checkin_configs (user_id, chest_item_count)
  SELECT p_user_id, chest_item_count FROM public.daily_checkin_configs WHERE id = v_general
  RETURNING id INTO v_config;
  INSERT INTO public.daily_checkin_days (config_id, day_number, dantes_amount, credits_amount)
  SELECT v_config, day_number, dantes_amount, credits_amount FROM public.daily_checkin_days WHERE config_id = v_general;
  INSERT INTO public.daily_checkin_chest_items (config_id, reward_type, reference_id, plan, min_amount, max_amount, weight)
  SELECT v_config, reward_type, reference_id, plan, min_amount, max_amount, weight FROM public.daily_checkin_chest_items WHERE config_id = v_general;
  RETURN v_config;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_clone_daily_checkin_config(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_clone_daily_checkin_config(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.claim_daily_checkin()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_today date := (now() AT TIME ZONE 'America/Fortaleza')::date;
  v_state public.daily_checkin_state%ROWTYPE;
  v_config public.daily_checkin_configs%ROWTYPE;
  v_day public.daily_checkin_days%ROWTYPE;
  v_item public.daily_checkin_chest_items%ROWTYPE;
  v_pack public.card_packs%ROWTYPE;
  v_day_number integer;
  v_amount integer;
  v_name text;
  v_card_id uuid;
  v_cards jsonb;
  v_rewards jsonb := '[]'::jsonb;
  v_current_plan text;
  v_current_expiry timestamptz;
  v_plan text;
  v_base timestamptz;
  v_extend boolean;
  v_already boolean;
  i integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Faça login para resgatar.'; END IF;

  SELECT plan, plan_expires_at INTO v_current_plan, v_current_expiry
  FROM public.profiles WHERE id = v_uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Perfil não encontrado.'; END IF;

  INSERT INTO public.daily_checkin_state (user_id) VALUES (v_uid) ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO v_state FROM public.daily_checkin_state WHERE user_id = v_uid FOR UPDATE;
  IF v_state.last_claim_date = v_today THEN
    RETURN jsonb_build_object('ok', false, 'error', 'already_claimed', 'day', v_state.last_day);
  END IF;

  IF v_state.last_claim_date = v_today - 1 THEN
    v_day_number := CASE WHEN v_state.last_day = 7 THEN 1 ELSE v_state.last_day + 1 END;
  ELSE
    v_day_number := 1;
  END IF;

  SELECT * INTO v_config FROM public.daily_checkin_configs WHERE user_id = v_uid;
  IF v_config.id IS NULL THEN SELECT * INTO v_config FROM public.daily_checkin_configs WHERE user_id IS NULL; END IF;
  IF v_config.id IS NULL THEN RAISE EXCEPTION 'Check-in ainda não configurado.'; END IF;

  IF v_day_number BETWEEN 1 AND 6 THEN
    SELECT * INTO v_day FROM public.daily_checkin_days WHERE config_id = v_config.id AND day_number = v_day_number;
    IF v_day.id IS NULL THEN RAISE EXCEPTION 'Prêmio do dia % não configurado.', v_day_number; END IF;
    UPDATE public.profiles
    SET points = COALESCE(points, 0) + v_day.dantes_amount,
        credits = COALESCE(credits, 0) + v_day.credits_amount
    WHERE id = v_uid;
    IF v_day.dantes_amount > 0 THEN
      v_rewards := v_rewards || jsonb_build_array(jsonb_build_object('type','dantes','label',v_day.dantes_amount || ' Dantes','amount',v_day.dantes_amount));
    END IF;
    IF v_day.credits_amount > 0 THEN
      v_rewards := v_rewards || jsonb_build_array(jsonb_build_object('type','credits','label',v_day.credits_amount || ' créditos de IA','amount',v_day.credits_amount));
    END IF;
  ELSE
    IF NOT EXISTS (SELECT 1 FROM public.daily_checkin_chest_items WHERE config_id = v_config.id) THEN
      RAISE EXCEPTION 'O baú ainda não foi configurado.';
    END IF;

    FOR v_item IN
      SELECT ci.* FROM public.daily_checkin_chest_items ci
      WHERE ci.config_id = v_config.id
      ORDER BY -ln(greatest(random(), 1e-12)) / ci.weight
      LIMIT LEAST(v_config.chest_item_count, (SELECT count(*) FROM public.daily_checkin_chest_items WHERE config_id = v_config.id))
    LOOP
      v_amount := floor(random() * (v_item.max_amount - v_item.min_amount + 1) + v_item.min_amount)::integer;
      CASE v_item.reward_type
        WHEN 'dantes' THEN
          UPDATE public.profiles SET points = COALESCE(points,0) + v_amount WHERE id = v_uid;
          v_rewards := v_rewards || jsonb_build_array(jsonb_build_object('type','dantes','label',v_amount || ' Dantes','amount',v_amount));
        WHEN 'credits' THEN
          UPDATE public.profiles SET credits = COALESCE(credits,0) + v_amount WHERE id = v_uid;
          v_rewards := v_rewards || jsonb_build_array(jsonb_build_object('type','credits','label',v_amount || ' créditos de IA','amount',v_amount));
        WHEN 'card' THEN
          SELECT name INTO v_name FROM public.cards WHERE id = v_item.reference_id;
          IF v_name IS NULL THEN RAISE EXCEPTION 'Uma carta configurada no baú não existe mais.'; END IF;
          INSERT INTO public.user_cards (user_id, card_id, quantity) VALUES (v_uid, v_item.reference_id, 1)
          ON CONFLICT (user_id, card_id) DO UPDATE SET quantity = public.user_cards.quantity + 1;
          v_rewards := v_rewards || jsonb_build_array(jsonb_build_object('type','card','label','Carta: ' || v_name,'amount',1,'reference_id',v_item.reference_id));
        WHEN 'pack' THEN
          SELECT * INTO v_pack FROM public.card_packs WHERE id = v_item.reference_id;
          IF v_pack.id IS NULL THEN RAISE EXCEPTION 'Um pack configurado no baú não existe mais.'; END IF;
          v_cards := '[]'::jsonb;
          FOR i IN 1..greatest(1, v_pack.card_count) LOOP
            v_card_id := public._draw_pack_card(CASE WHEN i = 1 THEN v_pack.guaranteed_card_type ELSE NULL END);
            IF v_card_id IS NULL AND i = 1 THEN v_card_id := public._draw_pack_card(NULL); END IF;
            IF v_card_id IS NOT NULL THEN
              INSERT INTO public.user_cards (user_id, card_id, quantity) VALUES (v_uid, v_card_id, 1)
              ON CONFLICT (user_id, card_id) DO UPDATE SET quantity = public.user_cards.quantity + 1;
              SELECT name INTO v_name FROM public.cards WHERE id = v_card_id;
              v_cards := v_cards || jsonb_build_array(jsonb_build_object('id',v_card_id,'name',v_name));
            END IF;
          END LOOP;
          IF jsonb_array_length(v_cards) = 0 THEN RAISE EXCEPTION 'Nenhuma carta disponível para o pack sorteado.'; END IF;
          v_rewards := v_rewards || jsonb_build_array(jsonb_build_object('type','pack','label','Pack: ' || v_pack.name,'amount',1,'cards',v_cards));
        WHEN 'wallpaper' THEN
          SELECT name INTO v_name FROM public.chat_wallpapers WHERE id = v_item.reference_id;
          IF v_name IS NULL THEN RAISE EXCEPTION 'Um fundo configurado no baú não existe mais.'; END IF;
          INSERT INTO public.user_wallpapers (user_id, wallpaper_id) VALUES (v_uid, v_item.reference_id)
          ON CONFLICT (user_id, wallpaper_id) DO NOTHING;
          GET DIAGNOSTICS v_already = ROW_COUNT;
          v_rewards := v_rewards || jsonb_build_array(jsonb_build_object('type','wallpaper','label','Fundo de chat: ' || v_name,'amount',1,'reference_id',v_item.reference_id,'new',v_already = 1));
        WHEN 'plan' THEN
          v_plan := v_item.plan;
          v_extend := false;
          IF v_current_plan <> 'free' AND v_current_expiry IS NOT NULL AND v_current_expiry > now() THEN
            IF (CASE v_current_plan WHEN 'dante_premium_plus' THEN 3 WHEN 'dante_premium' THEN 2 ELSE 1 END) >=
               (CASE v_item.plan WHEN 'dante_premium_plus' THEN 3 WHEN 'dante_premium' THEN 2 ELSE 1 END) THEN
              v_plan := v_current_plan;
            END IF;
            IF v_plan = v_current_plan THEN v_extend := true; END IF;
          END IF;
          v_base := CASE WHEN v_extend THEN v_current_expiry ELSE now() END;
          v_name := CASE v_plan WHEN 'dante_premium_plus' THEN 'Dante Premium+' WHEN 'dante_premium' THEN 'Dante Premium' ELSE 'Dante Plus' END;
          UPDATE public.profiles
          SET plan = v_plan,
              plan_expires_at = v_base + make_interval(days => v_amount),
              monthly_cycle_start = CASE WHEN v_extend THEN monthly_cycle_start ELSE now() END,
              messages_month = CASE WHEN v_extend THEN messages_month ELSE 0 END
          WHERE id = v_uid;
          v_rewards := v_rewards || jsonb_build_array(jsonb_build_object('type','plan','label',v_amount || ' dias de ' || v_name,'amount',v_amount,'plan',v_plan));
        ELSE
          RAISE EXCEPTION 'Recompensa não suportada.';
      END CASE;
    END LOOP;
  END IF;

  INSERT INTO public.daily_checkin_claims (user_id, claim_date, day_number, rewards)
  VALUES (v_uid, v_today, v_day_number, v_rewards);
  UPDATE public.daily_checkin_state SET last_day = v_day_number, last_claim_date = v_today WHERE user_id = v_uid;

  RETURN jsonb_build_object(
    'ok', true,
    'day', v_day_number,
    'claim_date', v_today,
    'next_day', CASE WHEN v_day_number = 7 THEN 1 ELSE v_day_number + 1 END,
    'rewards', v_rewards
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.claim_daily_checkin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.claim_daily_checkin() TO authenticated, service_role;

DELETE FROM public.task_submissions;
DELETE FROM public.tasks;