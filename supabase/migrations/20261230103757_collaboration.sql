CREATE FUNCTION public.open_deal_room(p_startup_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  investor uuid;
  startup public.startups%ROWTYPE;
  room uuid;
BEGIN
  IF NOT public.is_verified_investor(auth.uid()) THEN
    RAISE EXCEPTION 'Investor verification is required' USING ERRCODE = '42501';
  END IF;
  SELECT id INTO investor FROM public.investors WHERE user_id = auth.uid();
  SELECT * INTO startup FROM public.startups WHERE id = p_startup_id;
  IF NOT FOUND OR NOT public.startup_is_listed(p_startup_id) THEN
    RAISE EXCEPTION 'Startup not found' USING ERRCODE = 'P0002';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.connection_requests
    WHERE status = 'accepted' AND ((sender_id = auth.uid() AND receiver_id = startup.founder_id)
      OR (receiver_id = auth.uid() AND sender_id = startup.founder_id))
  ) THEN
    RAISE EXCEPTION 'An accepted connection is required to open a deal room' USING ERRCODE = '42501';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(investor::text || p_startup_id::text, 0));
  SELECT id INTO room FROM public.deal_rooms WHERE startup_id = p_startup_id AND investor_id = investor
    AND status = 'active' ORDER BY created_at, id LIMIT 1;
  IF room IS NULL THEN
    INSERT INTO public.deal_rooms (startup_id, investor_id, title)
    VALUES (p_startup_id, investor, startup.name || ' diligence') RETURNING id INTO room;
    INSERT INTO public.deal_room_activities (deal_room_id, actor_id, activity_type, description)
    VALUES (room, auth.uid(), 'room_opened', 'Opened a deal room');
  END IF;
  RETURN room;
END;
$$;

CREATE FUNCTION public.record_startup_view(p_startup_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF public.get_user_role(auth.uid()) IS NULL OR NOT public.startup_is_listed(p_startup_id)
    OR public.owns_startup(p_startup_id, auth.uid()) THEN RETURN; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text || p_startup_id::text, 0));
  IF NOT EXISTS (
    SELECT 1 FROM public.analytics_events WHERE user_id = auth.uid() AND entity_id = p_startup_id
      AND event_name = 'startup_view' AND created_at >= now() - interval '1 day'
  ) THEN
    INSERT INTO public.analytics_events (user_id, event_name, entity_type, entity_id)
    VALUES (auth.uid(), 'startup_view', 'startup', p_startup_id);
    UPDATE public.startups SET total_views = total_views + 1 WHERE id = p_startup_id;
  END IF;
END;
$$;

CREATE FUNCTION public.get_founder_activity(p_startup_id uuid)
RETURNS jsonb LANGUAGE sql SECURITY DEFINER STABLE SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'views', coalesce((SELECT jsonb_agg(v) FROM (
      SELECT created_at FROM public.analytics_events WHERE entity_type = 'startup' AND entity_id = p_startup_id
        AND event_name = 'startup_view' ORDER BY created_at DESC LIMIT 30
    ) v), '[]'::jsonb),
    'stages', coalesce((SELECT jsonb_agg(s) FROM (
      SELECT stage FROM public.crm_records WHERE startup_id = p_startup_id
    ) s), '[]'::jsonb)
  )
  WHERE public.owns_startup(p_startup_id, (SELECT auth.uid()))
    AND public.get_user_role((SELECT auth.uid())) = 'founder'
$$;

CREATE FUNCTION public.post_platform_announcement(p_title text, p_body text, p_role text, p_cta_url text)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  recipients int;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Administrator access is required' USING ERRCODE = '42501';
  END IF;
  IF coalesce(length(btrim(p_title)), 0) NOT BETWEEN 1 AND 160
    OR coalesce(length(btrim(p_body)), 0) NOT BETWEEN 1 AND 5000
    OR (p_role IS NOT NULL AND p_role NOT IN ('founder', 'investor', 'reviewer'))
    OR (p_cta_url IS NOT NULL AND p_cta_url !~ '^https://[^[:space:]]+$') THEN
    RAISE EXCEPTION 'Invalid announcement' USING ERRCODE = '23514';
  END IF;
  INSERT INTO public.notifications (user_id, type, title, body, data)
  SELECT id, 'admin_announcement', btrim(p_title), btrim(p_body),
    jsonb_strip_nulls(jsonb_build_object('cta_url', p_cta_url, 'sent_by', auth.uid()))
  FROM public.users WHERE is_active AND (p_role IS NULL OR role::text = p_role);
  GET DIAGNOSTICS recipients = ROW_COUNT;
  INSERT INTO public.audit_logs (actor_id, action, entity_type, new_data)
  VALUES (auth.uid(), 'announcement_posted', 'announcement', jsonb_build_object('recipients', recipients));
  RETURN recipients;
END;
$$;

REVOKE INSERT ON public.analytics_events FROM PUBLIC, anon, authenticated;
REVOKE INSERT, DELETE ON public.notifications FROM PUBLIC, anon, authenticated;
REVOKE UPDATE ON public.notifications FROM PUBLIC, anon, authenticated;
GRANT UPDATE (is_read, read_at) ON public.notifications TO authenticated;
REVOKE ALL ON FUNCTION public.open_deal_room(uuid), public.record_startup_view(uuid),
  public.get_founder_activity(uuid), public.post_platform_announcement(text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.open_deal_room(uuid), public.record_startup_view(uuid),
  public.get_founder_activity(uuid), public.post_platform_announcement(text, text, text, text) TO authenticated;
