CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, role text NOT NULL, UNIQUE(user_id, role));
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY roles_read_own ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
INSERT INTO public.user_roles(user_id,role) SELECT id,'admin' FROM public.profiles WHERE role='admin' ON CONFLICT DO NOTHING;
CREATE OR REPLACE FUNCTION public.is_admin(check_uid uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=check_uid AND role='admin') $$;
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT public.is_admin(auth.uid()) $$;
ALTER TABLE public.dante_reports ADD COLUMN reporter_type text NOT NULL DEFAULT 'legacy', ADD COLUMN reported_message_id uuid REFERENCES public.chat_messages(id) ON DELETE SET NULL, ADD COLUMN automatic_block_until timestamptz, ADD COLUMN reviewed_at timestamptz, ADD COLUMN reviewed_by uuid, ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
CREATE INDEX dante_reports_queue_idx ON public.dante_reports(status,reporter_type,created_at DESC);
CREATE UNIQUE INDEX dante_reports_unique_user_message ON public.dante_reports(user_id,reported_message_id) WHERE reporter_type='user' AND reported_message_id IS NOT NULL;
DROP POLICY "Apenas admin acessa denúncias" ON public.dante_reports;
CREATE POLICY reports_admin_only ON public.dante_reports FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
GRANT SELECT,UPDATE,DELETE ON public.dante_reports TO authenticated;
REVOKE INSERT ON public.dante_reports FROM authenticated;
GRANT ALL ON public.dante_reports TO service_role;
CREATE TABLE public.dante_report_actions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), report_id uuid NOT NULL REFERENCES public.dante_reports(id) ON DELETE CASCADE, user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, admin_id uuid NOT NULL, action text NOT NULL, note text NOT NULL DEFAULT '', block_until timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.dante_report_actions TO authenticated;
GRANT ALL ON public.dante_report_actions TO service_role;
ALTER TABLE public.dante_report_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY actions_admin_read ON public.dante_report_actions FOR SELECT TO authenticated USING (public.is_admin());
CREATE TABLE public.dante_warnings (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, report_id uuid REFERENCES public.dante_reports(id) ON DELETE SET NULL, message text NOT NULL, acknowledged_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.dante_warnings TO authenticated;
GRANT ALL ON public.dante_warnings TO service_role;
ALTER TABLE public.dante_warnings ENABLE ROW LEVEL SECURITY;
CREATE POLICY warnings_read ON public.dante_warnings FOR SELECT TO authenticated USING (user_id=auth.uid() OR public.is_admin());
CREATE OR REPLACE FUNCTION public.validate_dante_report() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF TG_OP='INSERT' AND NEW.reporter_type='legacy' AND auth.role()='service_role' THEN NEW.reporter_type:='dante'; END IF;
 IF NEW.reporter_type NOT IN ('user','dante','legacy') THEN RAISE EXCEPTION 'Origem inválida'; END IF;
 IF NEW.reported_message_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.chat_messages WHERE id=NEW.reported_message_id AND user_id=NEW.user_id AND session_id IS NOT DISTINCT FROM NEW.session_id AND role=CASE WHEN NEW.reporter_type='dante' THEN 'user' ELSE 'assistant' END) THEN RAISE EXCEPTION 'Mensagem incompatível com a denúncia'; END IF;
 NEW.updated_at:=now(); RETURN NEW;
END $$;
CREATE TRIGGER validate_dante_report BEFORE INSERT OR UPDATE ON public.dante_reports FOR EACH ROW EXECUTE FUNCTION public.validate_dante_report();
CREATE OR REPLACE FUNCTION public.protect_dante_moderation() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF auth.role()='authenticated' AND NOT public.is_admin() AND (NEW.role IS DISTINCT FROM OLD.role OR NEW.dante_immunity IS DISTINCT FROM OLD.dante_immunity OR NEW.dante_blocked_until IS DISTINCT FROM OLD.dante_blocked_until OR NEW.dante_block_reason IS DISTINCT FROM OLD.dante_block_reason) THEN RAISE EXCEPTION 'Somente a moderação pode alterar estas restrições'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protect_dante_moderation BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_dante_moderation();
CREATE OR REPLACE FUNCTION public.submit_dante_report(p_message_id uuid,p_reason text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE m public.chat_messages; rid uuid; previous_message text;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Não autenticado'; END IF;
 IF p_reason IS NULL OR p_reason NOT IN ('insult','threat_violence','jailbreak','other') THEN RAISE EXCEPTION 'Motivo inválido'; END IF;
 SELECT * INTO m FROM public.chat_messages WHERE id=p_message_id AND user_id=auth.uid() AND role='assistant';
 IF NOT FOUND THEN RAISE EXCEPTION 'Resposta não encontrada'; END IF;
 SELECT id INTO rid FROM public.dante_reports WHERE user_id=auth.uid() AND reported_message_id=m.id AND reporter_type='user';
 IF rid IS NOT NULL THEN RETURN rid; END IF;
 SELECT content INTO previous_message FROM public.chat_messages WHERE user_id=m.user_id AND session_id IS NOT DISTINCT FROM m.session_id AND role='user' AND created_at<m.created_at AND source<>'coffee_donation' ORDER BY created_at DESC LIMIT 1;
 INSERT INTO public.dante_reports(user_id,session_id,reported_message_id,reporter_type,user_message,dante_response,reason_type,severity,status) VALUES(m.user_id,m.session_id,m.id,'user',coalesce(previous_message,'Mensagem anterior indisponível.'),m.content,p_reason,'medium','pending') RETURNING id INTO rid;
 RETURN rid;
END $$;
CREATE OR REPLACE FUNCTION public.my_pending_report_sessions() RETURNS TABLE(session_id uuid) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT DISTINCT r.session_id FROM public.dante_reports r WHERE r.user_id=auth.uid() AND r.status='pending' AND r.session_id IS NOT NULL $$;
CREATE OR REPLACE FUNCTION public.acknowledge_dante_warning(p_warning_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN UPDATE public.dante_warnings SET acknowledged_at=now(),updated_at=now() WHERE id=p_warning_id AND user_id=auth.uid() AND acknowledged_at IS NULL; IF NOT FOUND THEN RAISE EXCEPTION 'Aviso não encontrado'; END IF; END $$;
CREATE OR REPLACE FUNCTION public.admin_manage_dante_report(p_report_id uuid,p_action text,p_note text DEFAULT '',p_duration text DEFAULT '24h') RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.dante_reports; until_date timestamptz; duration_minutes integer; immune boolean;
BEGIN
 IF NOT public.is_admin() THEN RAISE EXCEPTION 'Apenas administradores'; END IF;
 IF p_action IS NULL OR p_action NOT IN ('review','ignore','reopen','warn','suspend','unblock','immunity_on','immunity_off','delete_message') THEN RAISE EXCEPTION 'Ação inválida'; END IF;
 SELECT * INTO r FROM public.dante_reports WHERE id=p_report_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Denúncia não encontrada'; END IF;
 IF length(coalesce(p_note,''))>2000 THEN RAISE EXCEPTION 'Nota muito longa'; END IF;
 IF p_action IN ('warn','suspend') AND r.reporter_type<>'dante' THEN RAISE EXCEPTION 'A denúncia não acusa o usuário'; END IF;
 IF p_action='suspend' THEN
  IF public.is_admin(r.user_id) THEN RAISE EXCEPTION 'Não é permitido suspender administradores'; END IF;
  duration_minutes:=CASE p_duration WHEN '1h' THEN 60 WHEN '24h' THEN 1440 WHEN '7d' THEN 10080 ELSE NULL END;
  IF p_duration='permanent' THEN until_date:='9999-12-31T23:59:59Z'::timestamptz;
  ELSIF duration_minutes IS NOT NULL THEN until_date:=now()+make_interval(mins=>duration_minutes);
  ELSE RAISE EXCEPTION 'Duração inválida'; END IF;
  UPDATE public.profiles SET dante_blocked_until=until_date,dante_block_reason='violation' WHERE id=r.user_id;
  UPDATE public.dante_reports SET status='banned' WHERE id=r.id;
 ELSIF p_action='unblock' THEN UPDATE public.profiles SET dante_blocked_until=NULL,dante_block_reason=NULL WHERE id=r.user_id;
 ELSIF p_action IN ('immunity_on','immunity_off') THEN UPDATE public.profiles SET dante_immunity=(p_action='immunity_on') WHERE id=r.user_id;
 ELSIF p_action='delete_message' THEN
  IF r.reported_message_id IS NULL THEN RAISE EXCEPTION 'Não há mensagem exata vinculada'; END IF;
  DELETE FROM public.chat_messages WHERE id=r.reported_message_id AND user_id=r.user_id AND role=CASE WHEN r.reporter_type='dante' THEN 'user' ELSE 'assistant' END;
  IF NOT FOUND THEN RAISE EXCEPTION 'Mensagem não encontrada'; END IF;
 ELSIF p_action='warn' THEN
  IF length(trim(coalesce(p_note,'')))=0 THEN RAISE EXCEPTION 'Escreva o aviso ao usuário'; END IF;
  INSERT INTO public.dante_warnings(user_id,report_id,message) VALUES(r.user_id,r.id,trim(p_note));
  UPDATE public.dante_reports SET status='reviewed' WHERE id=r.id;
 ELSE UPDATE public.dante_reports SET status=CASE p_action WHEN 'review' THEN 'reviewed' WHEN 'ignore' THEN 'ignored' ELSE 'pending' END WHERE id=r.id;
 END IF;
 UPDATE public.dante_reports SET admin_notes=coalesce(p_note,''),reviewed_by=auth.uid(),reviewed_at=CASE WHEN p_action='reopen' THEN NULL ELSE now() END WHERE id=r.id;
 INSERT INTO public.dante_report_actions(report_id,user_id,admin_id,action,note,block_until) VALUES(r.id,r.user_id,auth.uid(),p_action,coalesce(p_note,''),until_date);
END $$;
REVOKE ALL ON FUNCTION public.submit_dante_report(uuid,text),public.my_pending_report_sessions(),public.acknowledge_dante_warning(uuid),public.admin_manage_dante_report(uuid,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_dante_report(uuid,text),public.my_pending_report_sessions(),public.acknowledge_dante_warning(uuid),public.admin_manage_dante_report(uuid,text,text,text) TO authenticated;
