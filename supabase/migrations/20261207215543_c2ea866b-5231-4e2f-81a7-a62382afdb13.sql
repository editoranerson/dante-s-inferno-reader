UPDATE public.daily_checkin_days SET dantes_amount = 2, credits_amount = 0 WHERE day_number BETWEEN 1 AND 6;

DROP POLICY "Public general checkin config" ON public.daily_checkin_configs;
DROP POLICY "Users read own checkin config" ON public.daily_checkin_configs;
CREATE POLICY "Read accessible checkin configs" ON public.daily_checkin_configs FOR SELECT USING (
  user_id IS NULL OR (auth.uid() IS NOT NULL AND (auth.uid() = user_id OR public.is_admin()))
);
CREATE INDEX daily_checkin_chest_items_config_idx ON public.daily_checkin_chest_items (config_id);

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
REVOKE EXECUTE ON FUNCTION public.admin_clone_daily_checkin_config(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_clone_daily_checkin_config(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.claim_daily_checkin(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := p_user_id;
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
  v_inserted integer;
  i integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Usuário não identificado.'; END IF;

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
            SELECT c.id INTO v_card_id FROM public.cards c
            WHERE (CASE WHEN i = 1 THEN v_pack.guaranteed_card_type ELSE NULL END IS NULL OR c.type = CASE WHEN i = 1 THEN v_pack.guaranteed_card_type ELSE NULL END)
              AND (c.max_supply IS NULL OR c.max_supply <= 0
                OR (SELECT count(*) FROM public.user_cards uc WHERE uc.card_id = c.id) < c.max_supply
                OR EXISTS (SELECT 1 FROM public.user_cards uc WHERE uc.card_id = c.id AND uc.user_id = v_uid))
            ORDER BY -ln(greatest(random(), 1e-12)) /
              (CASE greatest(1, least(5, c.difficulty_stars)) WHEN 1 THEN 60 WHEN 2 THEN 25 WHEN 3 THEN 10 WHEN 4 THEN 4 ELSE 1 END)
            LIMIT 1;
            IF v_card_id IS NULL AND i = 1 THEN
              SELECT c.id INTO v_card_id FROM public.cards c
              WHERE c.max_supply IS NULL OR c.max_supply <= 0
                OR (SELECT count(*) FROM public.user_cards uc WHERE uc.card_id = c.id) < c.max_supply
                OR EXISTS (SELECT 1 FROM public.user_cards uc WHERE uc.card_id = c.id AND uc.user_id = v_uid)
              ORDER BY -ln(greatest(random(), 1e-12)) /
                (CASE greatest(1, least(5, c.difficulty_stars)) WHEN 1 THEN 60 WHEN 2 THEN 25 WHEN 3 THEN 10 WHEN 4 THEN 4 ELSE 1 END)
              LIMIT 1;
            END IF;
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
          GET DIAGNOSTICS v_inserted = ROW_COUNT;
          v_rewards := v_rewards || jsonb_build_array(jsonb_build_object('type','wallpaper','label','Fundo de chat: ' || v_name,'amount',1,'reference_id',v_item.reference_id,'new',v_inserted = 1));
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
DROP FUNCTION public.claim_daily_checkin();
REVOKE EXECUTE ON FUNCTION public.claim_daily_checkin(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_daily_checkin(uuid) TO service_role;