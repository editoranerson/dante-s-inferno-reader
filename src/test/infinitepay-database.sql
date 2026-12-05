-- Run with the migration tool. All test writes roll back in a subtransaction.
DO $$
DECLARE v_user uuid; v_order uuid; v_second uuid; v_result jsonb; v_expiry timestamptz; v_count integer;
BEGIN
  SELECT id INTO v_user FROM public.profiles ORDER BY created_at LIMIT 1;
  IF v_user IS NULL THEN RAISE EXCEPTION 'Payment tests need an existing profile'; END IF;
  BEGIN
    PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
    PERFORM set_config('request.jwt.claim.role', 'service_role', true);
    UPDATE public.profiles SET plan='free', plan_expires_at=NULL, messages_month=0 WHERE id=v_user;
    INSERT INTO public.payment_orders(user_id,plan,amount_cents) VALUES(v_user,'dante_plus',490) RETURNING id INTO v_order;
    v_result := public.fulfill_infinitepay_order(v_order,'test-'||v_order,'test-invoice',490);
    SELECT plan_expires_at INTO v_expiry FROM public.profiles WHERE id=v_user;
    IF v_expiry <> now() + interval '720 hours' THEN RAISE EXCEPTION 'Must grant exactly 30 days'; END IF;
    UPDATE public.profiles SET messages_month=12 WHERE id=v_user;
    v_result := public.fulfill_infinitepay_order(v_order,'test-'||v_order,'test-invoice',490);
    SELECT messages_month INTO v_count FROM public.profiles WHERE id=v_user;
    IF v_count <> 12 OR NOT (v_result->>'already_paid')::boolean THEN RAISE EXCEPTION 'Duplicate must preserve quota'; END IF;
    INSERT INTO public.payment_orders(user_id,plan,amount_cents) VALUES(v_user,'dante_plus',490) RETURNING id INTO v_second;
    v_result := public.fulfill_infinitepay_order(v_second,'test-'||v_second,'test-invoice-2',490);
    IF (v_result->>'expires_at')::timestamptz <> v_expiry + interval '720 hours' THEN RAISE EXCEPTION 'Renewal must add 30 days'; END IF;
    SELECT messages_month INTO v_count FROM public.profiles WHERE id=v_user;
    IF v_count <> 12 THEN RAISE EXCEPTION 'Early renewal must preserve quota'; END IF;
    RAISE EXCEPTION USING ERRCODE='ZX001', MESSAGE='rollback successful payment tests';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
  END;
END; $$;