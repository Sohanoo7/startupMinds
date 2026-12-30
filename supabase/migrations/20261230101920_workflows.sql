-- Access for workflows introduced after the original schema.
CREATE POLICY notification_preferences_owner ON public.notification_preferences
FOR ALL TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE POLICY startup_members_manage ON public.startup_members
FOR ALL TO authenticated USING (
  public.owns_startup(startup_id, (SELECT auth.uid())) OR public.is_admin((SELECT auth.uid()))
);

CREATE POLICY pitch_versions_read ON public.pitch_versions FOR SELECT TO authenticated USING (
  public.owns_startup(startup_id, (SELECT auth.uid())) OR public.is_admin((SELECT auth.uid()))
  OR EXISTS (SELECT 1 FROM public.pitches WHERE id = pitch_id AND reviewer_id = (SELECT auth.uid()))
);
CREATE POLICY pitch_versions_insert ON public.pitch_versions FOR INSERT TO authenticated WITH CHECK (
  created_by = (SELECT auth.uid()) AND public.owns_startup(startup_id, (SELECT auth.uid()))
  AND EXISTS (SELECT 1 FROM public.pitches p WHERE p.id = pitch_id AND p.startup_id = pitch_versions.startup_id)
);
CREATE POLICY pitch_logs_read ON public.pitch_status_logs FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.pitches WHERE id = pitch_id AND
    (public.owns_startup(startup_id, (SELECT auth.uid())) OR reviewer_id = (SELECT auth.uid())
      OR public.is_admin((SELECT auth.uid()))))
);

CREATE POLICY reviews_read_admin ON public.pitch_reviews FOR SELECT TO authenticated
USING (public.is_admin((SELECT auth.uid())));
CREATE POLICY reviews_write_assigned ON public.pitch_reviews AS RESTRICTIVE
FOR ALL TO authenticated
USING (true)
WITH CHECK (
  reviewer_id = (SELECT auth.uid()) AND public.get_user_role((SELECT auth.uid())) = 'reviewer'
  AND EXISTS (SELECT 1 FROM public.pitches WHERE id = pitch_id AND reviewer_id = (SELECT auth.uid()))
);

CREATE POLICY custom_roles_super_admin ON public.custom_roles FOR ALL TO authenticated
USING (public.is_super_admin((SELECT auth.uid())));
CREATE POLICY role_assignments_super_admin ON public.user_role_assignments FOR ALL TO authenticated
USING (public.is_super_admin((SELECT auth.uid())));

CREATE POLICY investor_matches_read ON public.startup_matches FOR SELECT TO authenticated
USING (
  public.startup_is_listed(startup_id) AND public.is_verified_investor((SELECT auth.uid()))
  AND EXISTS (SELECT 1 FROM public.investors WHERE id = investor_id AND user_id = (SELECT auth.uid()))
);
CREATE POLICY investor_matches_dismiss ON public.startup_matches FOR UPDATE TO authenticated
USING (
  public.is_verified_investor((SELECT auth.uid()))
  AND EXISTS (SELECT 1 FROM public.investors WHERE id = investor_id AND user_id = (SELECT auth.uid()))
);
CREATE POLICY founder_matches_read ON public.startup_matches FOR SELECT TO authenticated
USING (public.owns_startup(startup_id, (SELECT auth.uid())));
REVOKE UPDATE ON public.startup_matches FROM PUBLIC, anon, authenticated;
GRANT UPDATE (is_dismissed) ON public.startup_matches TO authenticated;

CREATE POLICY event_registration_read ON public.event_registrations FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) OR public.is_admin((SELECT auth.uid())));
CREATE POLICY event_registration_cancel ON public.event_registrations FOR DELETE TO authenticated
USING (user_id = (SELECT auth.uid()));
CREATE POLICY event_registration_join ON public.event_registrations FOR INSERT TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid()) AND status IN ('registered', 'confirmed')
  AND registration_type IN ('attendee', 'pitcher')
  AND (startup_id IS NULL OR public.owns_startup(startup_id, (SELECT auth.uid())))
);

CREATE FUNCTION public.check_event_registration()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  target public.events%ROWTYPE;
BEGIN
  SELECT * INTO target FROM public.events WHERE id = NEW.event_id FOR UPDATE;
  IF target.status <> 'published' OR target.start_date <= now()
    OR target.registration_deadline <= now() THEN
    RAISE EXCEPTION 'Registration has closed' USING ERRCODE = '23514';
  END IF;
  IF target.max_participants IS NOT NULL AND (
    SELECT count(*) FROM public.event_registrations
    WHERE event_id = NEW.event_id AND status IN ('registered', 'confirmed')
  ) >= target.max_participants THEN
    RAISE EXCEPTION 'This event is full' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER check_event_registration BEFORE INSERT ON public.event_registrations
FOR EACH ROW WHEN (NEW.status IN ('registered', 'confirmed'))
EXECUTE FUNCTION public.check_event_registration();

CREATE TABLE IF NOT EXISTS public.deal_room_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_room_id uuid NOT NULL REFERENCES public.deal_rooms(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.users(id),
  content text NOT NULL CHECK (length(btrim(content)) BETWEEN 1 AND 10000),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.deal_room_notes ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON public.deal_room_notes TO authenticated;
GRANT ALL ON public.deal_room_notes TO service_role;
CREATE INDEX IF NOT EXISTS deal_room_notes_room_idx ON public.deal_room_notes(deal_room_id, created_at);

CREATE POLICY deal_room_notes_read ON public.deal_room_notes FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.deal_rooms WHERE id = deal_room_id));
CREATE POLICY deal_room_notes_write ON public.deal_room_notes FOR INSERT TO authenticated
WITH CHECK (author_id = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.deal_rooms WHERE id = deal_room_id));
CREATE POLICY deal_room_milestones_read ON public.deal_room_milestones FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.deal_rooms WHERE id = deal_room_id));
CREATE POLICY deal_room_milestones_write ON public.deal_room_milestones FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.deal_rooms WHERE id = deal_room_id AND status = 'active'));
CREATE POLICY deal_room_milestones_update ON public.deal_room_milestones FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.deal_rooms WHERE id = deal_room_id AND status = 'active'));
REVOKE UPDATE ON public.deal_room_milestones FROM PUBLIC, anon, authenticated;
GRANT UPDATE (status, completed_at) ON public.deal_room_milestones TO authenticated;
CREATE POLICY deal_room_activities_read ON public.deal_room_activities FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.deal_rooms WHERE id = deal_room_id));

CREATE POLICY data_room_docs_create ON public.data_room_documents FOR INSERT TO authenticated WITH CHECK (
  uploaded_by = (SELECT auth.uid())
  AND EXISTS (SELECT 1 FROM public.data_rooms r WHERE r.id = data_room_id
    AND public.owns_startup(r.startup_id, (SELECT auth.uid())))
);
CREATE POLICY data_room_docs_delete ON public.data_room_documents FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.data_rooms r WHERE r.id = data_room_id
    AND public.owns_startup(r.startup_id, (SELECT auth.uid())))
);

-- Buckets are private and new diligence files are uploaded under the account ID.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('data-room-files', 'data-room-files', false, 52428800,
    ARRAY['application/pdf', 'text/plain', 'text/csv', 'image/png', 'image/jpeg',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('kyc-documents', 'kyc-documents', false, 10485760, ARRAY['application/pdf', 'image/png', 'image/jpeg'])
ON CONFLICT (id) DO UPDATE SET public = false,
  file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY private_files_upload ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id IN ('data-room-files', 'kyc-documents')
  AND split_part(name, '/', 1) = (SELECT auth.uid())::text
  AND public.get_user_role((SELECT auth.uid())) = CASE bucket_id
    WHEN 'data-room-files' THEN 'founder'::public.user_role ELSE 'investor'::public.user_role END
);
CREATE POLICY private_files_read ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id IN ('data-room-files', 'kyc-documents')
  AND (public.is_admin((SELECT auth.uid())) OR
    (public.get_user_role((SELECT auth.uid())) IS NOT NULL AND split_part(name, '/', 1) = (SELECT auth.uid())::text))
);
CREATE POLICY private_files_delete ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id IN ('data-room-files', 'kyc-documents')
  AND split_part(name, '/', 1) = (SELECT auth.uid())::text
  AND public.get_user_role((SELECT auth.uid())) IS NOT NULL
);

CREATE POLICY conversation_participants_manage_self ON public.conversation_participants
FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY conversation_participants_read_self ON public.conversation_participants
FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
REVOKE UPDATE ON public.conversation_participants FROM PUBLIC, anon, authenticated;
GRANT UPDATE (last_read_at, unread_count) ON public.conversation_participants TO authenticated;

CREATE FUNCTION public.start_conversation(other_user uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  caller uuid := auth.uid();
  members uuid[];
  conversation uuid;
BEGIN
  IF caller IS NULL OR caller = other_user OR
     public.get_user_role(caller) NOT IN ('founder', 'investor') OR
     public.get_user_role(other_user) NOT IN ('founder', 'investor') OR
     public.get_user_role(caller) IS NULL OR public.get_user_role(other_user) IS NULL THEN
    RAISE EXCEPTION 'Conversation unavailable' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.connection_requests
    WHERE status = 'accepted' AND ((sender_id = caller AND receiver_id = other_user)
      OR (sender_id = other_user AND receiver_id = caller))) THEN
    RAISE EXCEPTION 'An accepted connection is required to start a conversation' USING ERRCODE = '42501';
  END IF;
  members := ARRAY[least(caller, other_user), greatest(caller, other_user)];
  PERFORM pg_advisory_xact_lock(hashtextextended(members::text, 0));
  SELECT id INTO conversation FROM public.conversations
  WHERE cardinality(participant_ids) = 2 AND participant_ids @> members
  ORDER BY created_at, id LIMIT 1;
  IF conversation IS NULL THEN
    INSERT INTO public.conversations (participant_ids) VALUES (members) RETURNING id INTO conversation;
  END IF;
  INSERT INTO public.conversation_participants (conversation_id, user_id)
  VALUES (conversation, caller), (conversation, other_user) ON CONFLICT DO NOTHING;
  RETURN conversation;
END;
$$;
REVOKE ALL ON FUNCTION public.start_conversation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_conversation(uuid) TO authenticated;

CREATE FUNCTION public.record_message_delivery()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  UPDATE public.conversations SET last_message = NEW.content, last_message_at = NEW.created_at
  WHERE id = NEW.conversation_id AND (last_message_at IS NULL OR last_message_at <= NEW.created_at);
  UPDATE public.conversation_participants SET unread_count = unread_count + 1
  WHERE conversation_id = NEW.conversation_id AND user_id <> NEW.sender_id;
  RETURN NEW;
END;
$$;
CREATE TRIGGER record_message_delivery AFTER INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.record_message_delivery();

REVOKE ALL ON FUNCTION public.get_startup_leaderboard(int, text, text) FROM PUBLIC, anon, authenticated;
CREATE FUNCTION public.rank_startups(
  p_type text DEFAULT 'health_score', p_industry text DEFAULT NULL,
  p_stage text DEFAULT NULL, p_limit int DEFAULT 50
)
RETURNS TABLE (
  id uuid, name text, slogan text, logo_url text, industry text, stage text, city text,
  health_score int, total_views int, total_likes int, total_bookmarks int,
  founder_name text, overall_score int
)
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = ''
AS $$
  SELECT s.id, s.name, s.slogan, s.logo_url, s.industry, s.stage::text, s.city, s.health_score,
    s.total_views, s.total_likes, s.total_bookmarks, u.full_name, coalesce(s.health_score, 0)
  FROM public.startups s JOIN public.users u ON u.id = s.founder_id
  WHERE public.startup_is_listed(s.id)
    AND (p_industry IS NULL OR s.industry = p_industry)
    AND (p_stage IS NULL OR s.stage::text = p_stage)
  ORDER BY CASE p_type
    WHEN 'most_viewed' THEN s.total_views
    WHEN 'most_liked' THEN s.total_likes
    WHEN 'most_bookmarked' THEN s.total_bookmarks
    ELSE coalesce(s.health_score, 0) END DESC, s.id
  LIMIT greatest(0, least(coalesce(p_limit, 50), 100))
$$;
REVOKE ALL ON FUNCTION public.rank_startups(text, text, text, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rank_startups(text, text, text, int) TO authenticated;

-- Refresh through the existing scoring trigger, which replaces the provisional value.
CREATE FUNCTION public.compute_startup_health_score(p_startup_id uuid)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  score int;
BEGIN
  IF NOT public.owns_startup(p_startup_id, auth.uid()) OR public.get_user_role(auth.uid()) IS DISTINCT FROM 'founder' THEN
    RAISE EXCEPTION 'Startup unavailable' USING ERRCODE = '42501';
  END IF;
  UPDATE public.startups SET health_score = CASE WHEN health_score = 0 THEN 1 ELSE 0 END
  WHERE id = p_startup_id RETURNING health_score INTO score;
  RETURN score;
END;
$$;
REVOKE ALL ON FUNCTION public.compute_startup_health_score(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.compute_startup_health_score(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.record_message_delivery(), public.check_event_registration() FROM PUBLIC, anon, authenticated;

ALTER POLICY "health_scores_select" ON public.startup_health_scores USING (
  public.owns_startup(startup_id, (SELECT auth.uid())) OR public.startup_is_listed(startup_id)
  OR public.is_admin((SELECT auth.uid()))
);

ALTER POLICY "audit_logs_insert" ON public.audit_logs TO authenticated
WITH CHECK (actor_id = (SELECT auth.uid()) AND action IN (
  'startup_created', 'pitch_version_restored', 'connection_requested',
  'connection_accepted', 'connection_rejected', 'connection_blocked'
));
