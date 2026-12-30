CREATE FUNCTION public.assign_pitch_reviewer()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NEW.status IN ('submitted', 'resubmitted') AND NEW.reviewer_id IS NULL THEN
    SELECT u.id INTO NEW.reviewer_id
    FROM public.users u
    WHERE u.is_active AND u.role = 'reviewer'
    ORDER BY (
      SELECT count(*) FROM public.pitches p WHERE p.reviewer_id = u.id
      AND p.status IN ('submitted', 'resubmitted', 'assigned', 'under_review')
    ), u.id
    LIMIT 1;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER z_assign_pitch_reviewer BEFORE INSERT OR UPDATE ON public.pitches
FOR EACH ROW EXECUTE FUNCTION public.assign_pitch_reviewer();

CREATE FUNCTION public.check_pitch_reviewer_input()
RETURNS trigger LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') AND NEW.reviewer_id IS NOT NULL THEN
    RAISE EXCEPTION 'Reviewer assignment is managed by the platform' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER check_pitch_reviewer_input BEFORE INSERT ON public.pitches
FOR EACH ROW EXECUTE FUNCTION public.check_pitch_reviewer_input();
ALTER POLICY pitches_insert_founder ON public.pitches WITH CHECK (
  public.owns_startup(startup_id, (SELECT auth.uid())) AND status IN ('draft', 'submitted')
  AND ai_quality_score IS NULL AND ai_analysis IS NULL
  AND admin_notes IS NULL AND rejection_reason IS NULL AND changes_requested IS NULL
);

CREATE FUNCTION public.write_pitch_status_change(
  pitch public.pitches, next_status public.pitch_status, actor uuid, note text
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  UPDATE public.pitches SET status = next_status,
    admin_notes = note,
    changes_requested = CASE WHEN next_status = 'changes_requested' THEN note END,
    rejection_reason = CASE WHEN next_status = 'rejected' THEN note END
  WHERE id = pitch.id;
  INSERT INTO public.pitch_status_logs(pitch_id, from_status, to_status, changed_by, notes)
  VALUES (pitch.id, pitch.status, next_status, actor, note);
  INSERT INTO public.notifications(user_id, type, title, body, data)
  SELECT founder_id, 'pitch_status_changed', 'Pitch ' || replace(next_status::text, '_', ' '),
    coalesce(nullif(note, ''), 'Open your pitch workspace for details.'),
    jsonb_build_object('pitch_id', pitch.id, 'status', next_status)
  FROM public.startups WHERE id = pitch.startup_id;
  INSERT INTO public.audit_logs(actor_id, action, entity_type, entity_id, old_data, new_data)
  VALUES (actor, 'pitch_status_changed', 'pitch', pitch.id,
    jsonb_build_object('status', pitch.status), jsonb_build_object('status', next_status));
END;
$$;

CREATE FUNCTION public.moderate_pitch(p_pitch_id uuid, p_status public.pitch_status, p_note text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  pitch public.pitches%ROWTYPE;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Administrator access is required' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO pitch FROM public.pitches WHERE id = p_pitch_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pitch not found' USING ERRCODE = 'P0002'; END IF;
  IF pitch.status = p_status THEN RETURN; END IF;
  IF NOT (
    (pitch.status IN ('submitted', 'assigned', 'under_review', 'resubmitted')
      AND p_status IN ('under_review', 'approved', 'changes_requested', 'rejected'))
    OR (pitch.status = 'approved' AND p_status IN ('published', 'changes_requested'))
    OR (pitch.status = 'published' AND p_status = 'archived')
  ) THEN
    RAISE EXCEPTION 'That status change is not available' USING ERRCODE = '23514';
  END IF;
  IF p_status IN ('rejected', 'changes_requested') AND coalesce(length(btrim(p_note)), 0) < 1 THEN
    RAISE EXCEPTION 'Please include a note for the founder' USING ERRCODE = '23514';
  END IF;
  PERFORM public.write_pitch_status_change(pitch, p_status, auth.uid(), left(p_note, 5000));
END;
$$;

CREATE FUNCTION public.submit_pitch_review(
  p_pitch_id uuid, p_team int, p_market int, p_product int, p_traction int,
  p_financials int, p_feedback text, p_recommendation text
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  pitch public.pitches%ROWTYPE;
  next_status public.pitch_status;
BEGIN
  IF public.get_user_role(auth.uid()) IS DISTINCT FROM 'reviewer' THEN
    RAISE EXCEPTION 'Reviewer access is required' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO pitch FROM public.pitches WHERE id = p_pitch_id AND reviewer_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pitch not found' USING ERRCODE = 'P0002'; END IF;
  IF pitch.status NOT IN ('submitted', 'assigned', 'under_review', 'resubmitted') THEN
    RAISE EXCEPTION 'The pitch is no longer in review' USING ERRCODE = '23514';
  END IF;
  next_status := CASE p_recommendation WHEN 'approve' THEN 'approved'
    WHEN 'request_changes' THEN 'changes_requested' WHEN 'reject' THEN 'rejected' END;
  IF next_status IS NULL OR coalesce(length(btrim(p_feedback)), 0) NOT BETWEEN 50 AND 5000 THEN
    RAISE EXCEPTION 'Review feedback or recommendation is invalid' USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.pitch_reviews (
    pitch_id, reviewer_id, team_strength, market_potential, solution_quality, traction,
    business_model, feedback, recommendation, overall_score
  ) VALUES (
    pitch.id, auth.uid(), p_team, p_market, p_product, p_traction, p_financials,
    btrim(p_feedback), p_recommendation, round((p_team + p_market + p_product + p_traction + p_financials) / 5.0, 2)
  )
  ON CONFLICT (pitch_id, reviewer_id) DO UPDATE SET
    team_strength = EXCLUDED.team_strength, market_potential = EXCLUDED.market_potential,
    solution_quality = EXCLUDED.solution_quality, traction = EXCLUDED.traction,
    business_model = EXCLUDED.business_model, feedback = EXCLUDED.feedback,
    recommendation = EXCLUDED.recommendation, overall_score = EXCLUDED.overall_score;

  PERFORM public.write_pitch_status_change(pitch, next_status, auth.uid(), btrim(p_feedback));
END;
$$;

CREATE FUNCTION public.queue_investor_document()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  owner_id uuid;
BEGIN
  SELECT user_id INTO owner_id FROM public.investors WHERE id = NEW.investor_id;
  IF current_setting('request.jwt.claim.role', true) = 'service_role' OR auth.uid() IS NULL THEN RETURN NEW; END IF;
  IF NOT EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'kyc-documents' AND name = NEW.document_url)
     OR split_part(NEW.document_url, '/', 1) <> owner_id::text THEN
    RAISE EXCEPTION 'A private upload is required' USING ERRCODE = '23514';
  END IF;
  UPDATE public.investors SET kyc_status = 'under_review' WHERE id = NEW.investor_id
    AND kyc_status IN ('pending', 'rejected');
  RETURN NEW;
END;
$$;
CREATE TRIGGER queue_investor_document AFTER INSERT ON public.kyc_documents
FOR EACH ROW EXECUTE FUNCTION public.queue_investor_document();

CREATE FUNCTION public.review_investor(p_investor_id uuid, p_approve boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  next_status public.kyc_status := CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Administrator access is required' USING ERRCODE = '42501';
  END IF;
  PERFORM 1 FROM public.investors WHERE id = p_investor_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Investor not found' USING ERRCODE = 'P0002'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.kyc_documents WHERE investor_id = p_investor_id AND status = 'pending') THEN
    RAISE EXCEPTION 'The investor has no pending documents' USING ERRCODE = '23514';
  END IF;
  UPDATE public.kyc_documents SET status = next_status, reviewed_at = now(), reviewer_id = auth.uid()
  WHERE investor_id = p_investor_id AND status = 'pending';
  UPDATE public.investors SET kyc_status = next_status, is_verified = p_approve WHERE id = p_investor_id;
  INSERT INTO public.audit_logs(actor_id, action, entity_type, entity_id, new_data)
  VALUES (auth.uid(), 'investor_reviewed', 'investor', p_investor_id, jsonb_build_object('kyc_status', next_status));
END;
$$;

CREATE FUNCTION public.admin_user_directory()
RETURNS TABLE (id uuid, full_name text, email text, role public.user_role,
  avatar_url text, is_active boolean, is_verified boolean, created_at timestamptz, last_login_at timestamptz)
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = ''
AS $$
  SELECT u.id, u.full_name, u.email, u.role, u.avatar_url, u.is_active, u.is_verified, u.created_at, u.last_login_at
  FROM public.users u WHERE public.is_admin((SELECT auth.uid()))
  ORDER BY u.created_at DESC
$$;

REVOKE ALL ON FUNCTION public.assign_pitch_reviewer(), public.check_pitch_reviewer_input(), public.queue_investor_document(),
  public.write_pitch_status_change(public.pitches, public.pitch_status, uuid, text)
FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.moderate_pitch(uuid, public.pitch_status, text),
  public.submit_pitch_review(uuid, int, int, int, int, int, text, text),
  public.review_investor(uuid, boolean), public.admin_user_directory() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.moderate_pitch(uuid, public.pitch_status, text),
  public.submit_pitch_review(uuid, int, int, int, int, int, text, text),
  public.review_investor(uuid, boolean), public.admin_user_directory() TO authenticated;
