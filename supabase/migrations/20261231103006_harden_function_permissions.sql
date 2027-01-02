-- Pin lookup paths on functions reported by the database security advisor.
ALTER FUNCTION public.update_startup_search_vector() SET search_path = pg_catalog, public;
ALTER FUNCTION public.update_updated_at() SET search_path = pg_catalog, public;
ALTER FUNCTION public.handle_user_login() SET search_path = pg_catalog, public;
ALTER FUNCTION public.get_startup_leaderboard(integer, text, text) SET search_path = pg_catalog, public;

-- Trigger-only functions do not need to be public RPC endpoints.
REVOKE EXECUTE ON FUNCTION public.notify_connection_request(), public.notify_event_registration(), public.recompute_health_score_on_update(), public.snapshot_pitch_on_update(), public.update_reputation_on_bookmark(), public.update_reputation_on_comment(), public.update_reputation_on_connection(), public.update_reputation_on_like(), public.update_reputation_on_pitch_approval() FROM PUBLIC, anon, authenticated;
