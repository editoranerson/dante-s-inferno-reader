CREATE INDEX dante_report_actions_report_idx ON public.dante_report_actions(report_id,created_at DESC);
CREATE INDEX dante_report_actions_user_idx ON public.dante_report_actions(user_id);
CREATE INDEX dante_reports_message_idx ON public.dante_reports(reported_message_id);
CREATE INDEX dante_warnings_report_idx ON public.dante_warnings(report_id);
CREATE INDEX dante_warnings_user_idx ON public.dante_warnings(user_id,created_at DESC);
COMMENT ON FUNCTION public.submit_dante_report(uuid,text) IS 'Intentional authenticated SECURITY DEFINER: validates auth.uid(), ownership and assistant role; snapshots only the caller conversation. No anon access.';
COMMENT ON FUNCTION public.my_pending_report_sessions() IS 'Intentional authenticated SECURITY DEFINER: returns only session IDs owned by auth.uid(), never report content or admin notes.';
COMMENT ON FUNCTION public.acknowledge_dante_warning(uuid) IS 'Intentional authenticated SECURITY DEFINER: can only acknowledge an unread warning owned by auth.uid().';
COMMENT ON FUNCTION public.admin_manage_dante_report(uuid,text,text,text) IS 'Intentional authenticated SECURITY DEFINER: checks protected user_roles via is_admin before any read or mutation; atomic decisions with audit records.';