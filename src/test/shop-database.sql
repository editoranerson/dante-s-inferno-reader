-- All fixture changes are rolled back inside the exception subtransaction.
DO $$
DECLARE
  u uuid; item uuid; money_item uuid; before_points integer; before_credits integer;
  after_points integer; after_credits integer; order_data jsonb; order_id uuid;
  receipt jsonb; count_redemptions integer; remaining integer;
BEGIN
  SELECT id INTO u FROM public.profiles ORDER BY created_at LIMIT 1;
  IF u IS NULL THEN RAISE EXCEPTION 'No profile available for transactional test'; END IF;
  BEGIN
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
    PERFORM set_config('request.jwt.claim.sub',u::text,true);
    PERFORM set_config('request.jwt.claim.role','authenticated',true);
    SELECT coalesce(points,0),coalesce(credits,0) INTO before_points,before_credits FROM public.profiles WHERE id=u;
    UPDATE public.profiles SET points=1000,credits=10 WHERE id=u;
    INSERT INTO public.shop_items(name,reward_type,purchase_mode,price_dantes,price_cents,dantes_amount,credits_amount,stock)
    VALUES('Transactional combo test','combo','both',50,990,300,30,2) RETURNING id INTO item;
    receipt:=public.redeem_shop_item(item);
    SELECT points,credits INTO after_points,after_credits FROM public.profiles WHERE id=u;
    IF after_points<>1250 OR after_credits<>40 THEN RAISE EXCEPTION 'Combo redemption did not deduct 50 and deliver 300 Dantes + 30 credits'; END IF;
    SELECT stock INTO remaining FROM public.shop_items WHERE id=item;
    IF remaining<>1 THEN RAISE EXCEPTION 'Redemption did not consume one unit'; END IF;

    INSERT INTO public.shop_items(name,reward_type,purchase_mode,price_cents,dantes_amount,credits_amount,stock)
    VALUES('Money-only combo test','combo','money',990,300,30,1) RETURNING id INTO money_item;
    BEGIN
      PERFORM public.redeem_shop_item(money_item);
      RAISE EXCEPTION 'Money-only item was redeemable using Dantes';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> 'Este item aceita somente dinheiro' THEN RAISE; END IF;
    END;

    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','service_role')::text,true);
    PERFORM set_config('request.jwt.claim.role','service_role',true);
    order_data:=public.create_shop_payment_order(u,money_item);
    order_id:=(order_data->>'id')::uuid;
    SELECT stock INTO remaining FROM public.shop_items WHERE id=money_item;
    IF remaining<>0 THEN RAISE EXCEPTION 'Checkout did not reserve the last unit'; END IF;
    BEGIN
      PERFORM public.create_shop_payment_order(u,money_item);
      RAISE EXCEPTION 'The last unit was sold twice';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> 'Item sem estoque' THEN RAISE; END IF;
    END;
    -- Changing the product after checkout must not change the purchased reward.
    UPDATE public.shop_items SET dantes_amount=900,credits_amount=90 WHERE id=money_item;
    receipt:=public.fulfill_infinitepay_order(order_id,'shop-test-transaction','shop-test-invoice',(order_data->>'amount_cents')::integer);
    SELECT points,credits INTO after_points,after_credits FROM public.profiles WHERE id=u;
    IF after_points<>1550 OR after_credits<>70 THEN RAISE EXCEPTION 'Paid combo did not deliver its original 300 Dantes + 30 credits'; END IF;
    receipt:=public.fulfill_infinitepay_order(order_id,'shop-test-transaction','shop-test-invoice',(order_data->>'amount_cents')::integer);
    SELECT points,credits INTO after_points,after_credits FROM public.profiles WHERE id=u;
    IF after_points<>1550 OR after_credits<>70 THEN RAISE EXCEPTION 'Paid combo delivered twice'; END IF;
    SELECT count(*) INTO count_redemptions FROM public.shop_redemptions WHERE payment_order_id=order_id;
    IF count_redemptions<>1 THEN RAISE EXCEPTION 'Duplicate paid redemption'; END IF;

    -- A failure before obtaining a checkout link restores the reservation once only.
    UPDATE public.shop_items SET stock=1 WHERE id=money_item;
    order_data:=public.create_shop_payment_order(u,money_item);
    PERFORM public.cancel_unlinked_shop_order((order_data->>'id')::uuid);
    PERFORM public.cancel_unlinked_shop_order((order_data->>'id')::uuid);
    SELECT stock INTO remaining FROM public.shop_items WHERE id=money_item;
    IF remaining<>1 THEN RAISE EXCEPTION 'Cancellation failed to restore exactly one unit'; END IF;
    RAISE SQLSTATE 'ZT001' USING MESSAGE='All shop database assertions passed; rollback fixtures';
  EXCEPTION WHEN SQLSTATE 'ZT001' THEN
    RAISE NOTICE 'Shop rules passed: combo redemption, money-only guard, stock reservation, reward snapshot, single fulfillment and cancellation.';
  END;
  SELECT coalesce(points,0),coalesce(credits,0) INTO after_points,after_credits FROM public.profiles WHERE id=u;
  IF before_points IS DISTINCT FROM after_points OR before_credits IS DISTINCT FROM after_credits THEN RAISE EXCEPTION 'Fixture rollback failed'; END IF;
END;
$$;