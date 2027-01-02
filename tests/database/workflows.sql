-- Run after the migrations as the database owner. Fixtures are rolled back.
BEGIN;

INSERT INTO auth.users (id, email, raw_user_meta_data, email_confirmed_at) VALUES
  ('00000000-0000-4000-8000-000000000001', 'founder@example.test', '{"role":"founder","full_name":"QA Founder"}', now()),
  ('00000000-0000-4000-8000-000000000002', 'investor@example.test', '{"role":"investor","full_name":"QA Investor"}', now()),
  ('00000000-0000-4000-8000-000000000003', 'reviewer@example.test', '{"role":"founder","full_name":"QA Reviewer"}', now()),
  ('00000000-0000-4000-8000-000000000004', 'admin@example.test', '{"role":"founder","full_name":"QA Admin"}', now()),
  ('00000000-0000-4000-8000-000000000005', 'another@example.test', '{"role":"founder","full_name":"QA Other"}', now());
UPDATE public.users SET role = 'reviewer' WHERE id = '00000000-0000-4000-8000-000000000003';
UPDATE public.users SET role = 'super_admin' WHERE id = '00000000-0000-4000-8000-000000000004';
INSERT INTO public.investors (id, user_id, organization, is_verified, kyc_status)
VALUES ('00000000-0000-4000-8000-000000000021', '00000000-0000-4000-8000-000000000002', 'QA Angels', false, 'pending');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);

DO $$
BEGIN
  IF public.get_my_profile()->>'email' <> 'founder@example.test' THEN
    RAISE EXCEPTION 'Own profile should include the account email';
  END IF;
  BEGIN
    UPDATE public.users SET role = 'super_admin' WHERE id = auth.uid();
    RAISE EXCEPTION 'Profile edits cannot change a user role';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END;
$$;

INSERT INTO public.startups (id, founder_id, name, description, industry, stage)
VALUES ('00000000-0000-4000-8000-000000000011', auth.uid(), 'QA Gridleaf',
  'Synthetic startup used to verify the fundraiser workflows.', 'CleanTech', 'seed');
INSERT INTO public.pitches (id, startup_id, status, company_overview, submitted_at, mrr)
VALUES ('00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000011',
  'submitted', 'A fictional seed-stage solar startup.', now(), 200000);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.pitches WHERE id = '00000000-0000-4000-8000-000000000012'
    AND reviewer_id = '00000000-0000-4000-8000-000000000003') THEN
    RAISE EXCEPTION 'A submitted pitch should be assigned to the available reviewer';
  END IF;
  IF public.compute_startup_health_score('00000000-0000-4000-8000-000000000011') NOT BETWEEN 0 AND 100 THEN
    RAISE EXCEPTION 'Health score must be in range';
  END IF;
END;
$$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.pitches WHERE id = '00000000-0000-4000-8000-000000000012') THEN
    RAISE EXCEPTION 'An unverified investor cannot read a private pitch';
  END IF;
  BEGIN
    UPDATE public.investors SET kyc_status = 'approved', is_verified = true WHERE user_id = auth.uid();
    RAISE EXCEPTION 'Investors cannot approve their own KYC';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END;
$$;

INSERT INTO storage.objects (bucket_id, name) VALUES
  ('kyc-documents', '00000000-0000-4000-8000-000000000002/fixture.pdf');
INSERT INTO public.kyc_documents (investor_id, document_type, document_url)
VALUES ('00000000-0000-4000-8000-000000000021', 'Proof of identity',
  '00000000-0000-4000-8000-000000000002/fixture.pdf');

SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000003', true);
SELECT public.submit_pitch_review('00000000-0000-4000-8000-000000000012', 7, 8, 7, 6, 8,
  'Synthetic QA feedback with an actionable note on recurring revenue.', 'approve');

SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000004', true);
SELECT public.moderate_pitch('00000000-0000-4000-8000-000000000012', 'published', 'Release approved.');
SELECT public.review_investor('00000000-0000-4000-8000-000000000021', true);

SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.pitches WHERE id = '00000000-0000-4000-8000-000000000012') THEN
    RAISE EXCEPTION 'Verified investors can read a published pitch';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.rank_startups('health_score', 'CleanTech', 'seed', 10)
    WHERE id = '00000000-0000-4000-8000-000000000011') THEN
    RAISE EXCEPTION 'The published startup should appear on the filtered leaderboard';
  END IF;
END;
$$;
INSERT INTO public.connection_requests (id, sender_id, receiver_id, message)
VALUES ('00000000-0000-4000-8000-000000000031', auth.uid(),
  '00000000-0000-4000-8000-000000000001', 'Can we schedule an introduction?');

SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
UPDATE public.connection_requests SET status = 'accepted'
WHERE id = '00000000-0000-4000-8000-000000000031';

DO $$
DECLARE
  room uuid;
BEGIN
  room := public.start_conversation('00000000-0000-4000-8000-000000000002');
  IF room IS DISTINCT FROM public.start_conversation('00000000-0000-4000-8000-000000000002') THEN
    RAISE EXCEPTION 'Conversation creation should be idempotent';
  END IF;
  INSERT INTO public.messages (conversation_id, sender_id, content) VALUES (room, auth.uid(), 'Hello from QA');
END;
$$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
DO $$
DECLARE
  room uuid;
BEGIN
  room := public.open_deal_room('00000000-0000-4000-8000-000000000011');
  IF room IS DISTINCT FROM public.open_deal_room('00000000-0000-4000-8000-000000000011') THEN
    RAISE EXCEPTION 'Deal room creation should be idempotent';
  END IF;
  INSERT INTO public.deal_room_notes (deal_room_id, author_id, content) VALUES (room, auth.uid(), 'A diligence note');
  PERFORM public.record_startup_view('00000000-0000-4000-8000-000000000011');
  PERFORM public.record_startup_view('00000000-0000-4000-8000-000000000011');
END;
$$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.deal_room_notes WHERE content = 'A diligence note') THEN
    RAISE EXCEPTION 'The founder should see a note in their deal room';
  END IF;
  IF jsonb_array_length(public.get_founder_activity('00000000-0000-4000-8000-000000000011')->'views') <> 1 THEN
    RAISE EXCEPTION 'Repeated startup visits by the same investor should be counted once';
  END IF;
END;
$$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000005', true);
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.messages WHERE content = 'Hello from QA') THEN
    RAISE EXCEPTION 'Messages must only be visible to participants';
  END IF;
  IF EXISTS (SELECT 1 FROM storage.objects WHERE name LIKE '%/fixture.pdf') THEN
    RAISE EXCEPTION 'KYC documents must only be visible to their owner and authorized administrators';
  END IF;
  IF EXISTS (SELECT 1 FROM public.deal_room_notes WHERE content = 'A diligence note') THEN
    RAISE EXCEPTION 'Only room participants and authorized admins can read deal notes';
  END IF;
END;
$$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
INSERT INTO public.pitches (id, startup_id, company_overview)
VALUES ('00000000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000000011', 'Before restore');
INSERT INTO public.pitch_versions (id, pitch_id, startup_id, version, snapshot, created_by)
VALUES ('00000000-0000-4000-8000-000000000014', '00000000-0000-4000-8000-000000000013',
  '00000000-0000-4000-8000-000000000011', 1, '{"company_overview":"After restore","status":"published"}', auth.uid());
SELECT public.restore_pitch_version('00000000-0000-4000-8000-000000000014');
DO $$
DECLARE
  limited boolean := false;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.pitches WHERE id = '00000000-0000-4000-8000-000000000013'
    AND company_overview = 'After restore' AND status = 'draft') THEN
    RAISE EXCEPTION 'Restoring a version must copy content without publishing the pitch';
  END IF;
  FOR attempt IN 1..10 LOOP
    limited := (public.consume_request_budget('matchmaking') > 0) OR limited;
  END LOOP;
  IF NOT limited OR public.consume_request_budget('health_score') <> 0 THEN
    RAISE EXCEPTION 'A saturated budget must reject requests within its own operation';
  END IF;
END;
$$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000005', true);
DO $$
BEGIN
  IF public.consume_request_budget('matchmaking') <> 0 THEN
    RAISE EXCEPTION 'Another account must have its own request budget';
  END IF;
  BEGIN
    PERFORM public.restore_pitch_version('00000000-0000-4000-8000-000000000014');
    RAISE EXCEPTION 'Unrelated accounts must not restore a pitch';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;
END;
$$;

RESET ROLE;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.audit_logs WHERE action = 'pitch_version_restored'
    AND entity_id = '00000000-0000-4000-8000-000000000013') THEN
    RAISE EXCEPTION 'The successful restore must be audited';
  END IF;
  IF has_function_privilege('anon', 'public.consume_request_budget(text)', 'EXECUTE')
    OR has_function_privilege('anon', 'public.restore_pitch_version(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Anonymous clients must not consume protected budgets or restore pitches';
  END IF;
END;
$$;

SET LOCAL ROLE anon;
DO $$
BEGIN
  IF NOT public.workspace_ready() THEN
    RAISE EXCEPTION 'The public readiness check must be able to verify the private schema';
  END IF;
END;
$$;
RESET ROLE;

ROLLBACK;
