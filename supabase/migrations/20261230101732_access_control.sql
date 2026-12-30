-- Keep signup metadata separate from the platform's trusted role assignments.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  account_role public.user_role;
BEGIN
  account_role := CASE WHEN NEW.raw_user_meta_data->>'role' = 'investor'
    THEN 'investor'::public.user_role ELSE 'founder'::public.user_role END;

  INSERT INTO public.users (id, email, full_name, avatar_url, role, email_verified)
  VALUES (
    NEW.id, NEW.email,
    left(coalesce(nullif(btrim(NEW.raw_user_meta_data->>'full_name'), ''), split_part(NEW.email, '@', 1)), 120),
    NEW.raw_user_meta_data->>'avatar_url', account_role, NEW.email_confirmed_at IS NOT NULL
  );
  INSERT INTO public.notification_preferences (user_id) VALUES (NEW.id);
  INSERT INTO public.reputation_scores (user_id) VALUES (NEW.id);
  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id)
  VALUES (NEW.id, 'user_registered', 'user', NEW.id);
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.sync_auth_profile()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  UPDATE public.users SET email = NEW.email, email_verified = NEW.email_confirmed_at IS NOT NULL,
    last_login_at = NEW.last_sign_in_at
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_profile_changed
AFTER UPDATE OF email, email_confirmed_at, last_sign_in_at ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.sync_auth_profile();

CREATE OR REPLACE FUNCTION public.get_user_role(uid uuid)
RETURNS public.user_role
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = ''
AS $$ SELECT role FROM public.users WHERE id = uid AND is_active $$;

CREATE OR REPLACE FUNCTION public.is_admin(uid uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = ''
AS $$ SELECT coalesce(public.get_user_role(uid) IN ('sub_admin', 'super_admin'), false) $$;

CREATE OR REPLACE FUNCTION public.is_super_admin(uid uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = ''
AS $$ SELECT coalesce(public.get_user_role(uid) = 'super_admin', false) $$;

CREATE OR REPLACE FUNCTION public.is_verified_investor(uid uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.investors i JOIN public.users u ON u.id = i.user_id
    WHERE u.id = uid AND u.is_active AND u.role = 'investor'
      AND i.is_verified AND i.kyc_status = 'approved'
  )
$$;

CREATE FUNCTION public.owns_startup(startup uuid, actor uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = ''
AS $$ SELECT EXISTS (SELECT 1 FROM public.startups WHERE id = startup AND founder_id = actor) $$;

CREATE FUNCTION public.startup_is_listed(startup uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.pitches p JOIN public.startups s ON s.id = p.startup_id
    JOIN public.users u ON u.id = s.founder_id
    WHERE p.startup_id = startup AND p.status = 'published' AND u.is_active
  )
$$;

-- Use non-recursive ownership predicates for startups and pitches.
DROP POLICY "startups_select_published" ON public.startups;
CREATE POLICY startups_select_listed ON public.startups FOR SELECT USING (
  public.startup_is_listed(id) OR founder_id = (SELECT auth.uid()) OR public.is_admin((SELECT auth.uid()))
  OR EXISTS (SELECT 1 FROM public.pitches WHERE startup_id = startups.id AND reviewer_id = (SELECT auth.uid()))
);

DROP POLICY "pitches_select_own_startup" ON public.pitches;
CREATE POLICY pitches_select_visible ON public.pitches FOR SELECT USING (
  public.owns_startup(startup_id, (SELECT auth.uid()))
  OR reviewer_id = (SELECT auth.uid())
  OR (status = 'published' AND public.startup_is_listed(startup_id) AND public.is_verified_investor((SELECT auth.uid())))
  OR public.is_admin((SELECT auth.uid()))
);

DROP POLICY "pitches_insert_founder" ON public.pitches;
CREATE POLICY pitches_insert_founder ON public.pitches FOR INSERT WITH CHECK (
  public.owns_startup(startup_id, (SELECT auth.uid())) AND status IN ('draft', 'submitted')
  AND reviewer_id IS NULL AND ai_quality_score IS NULL AND ai_analysis IS NULL
  AND admin_notes IS NULL AND rejection_reason IS NULL AND changes_requested IS NULL
);

DROP POLICY "pitches_update_founder_or_admin" ON public.pitches;
CREATE POLICY pitches_update_authorized ON public.pitches FOR UPDATE USING (
  public.owns_startup(startup_id, (SELECT auth.uid())) OR reviewer_id = (SELECT auth.uid())
  OR public.is_admin((SELECT auth.uid()))
);

-- Enforce role, verification and moderation boundaries on direct Data API writes.
CREATE FUNCTION public.guard_platform_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path = ''
AS $$
DECLARE
  actor_role public.user_role := public.get_user_role(auth.uid());
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN RETURN NEW; END IF;

  IF TG_TABLE_NAME = 'users' THEN
    IF ROW(NEW.id, NEW.email, NEW.email_verified, NEW.two_factor_secret, NEW.two_factor_enabled)
       IS DISTINCT FROM ROW(OLD.id, OLD.email, OLD.email_verified, OLD.two_factor_secret, OLD.two_factor_enabled)
       OR (actor_role IS DISTINCT FROM 'super_admin' AND NEW.is_active IS DISTINCT FROM OLD.is_active)
       OR (coalesce(actor_role NOT IN ('sub_admin', 'super_admin'), true)
         AND ROW(NEW.role, NEW.is_verified) IS DISTINCT FROM ROW(OLD.role, OLD.is_verified))
       OR (actor_role = 'sub_admin' AND (OLD.role = 'super_admin' OR NEW.role = 'super_admin')) THEN
      RAISE EXCEPTION 'Only authorized administrators may change account privileges' USING ERRCODE = '42501';
    END IF;
  ELSIF TG_TABLE_NAME = 'investors' THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.is_verified OR NEW.kyc_status NOT IN ('pending', 'under_review') THEN
        RAISE EXCEPTION 'Investor verification requires an administrator' USING ERRCODE = '42501';
      END IF;
    ELSIF NEW.user_id IS DISTINCT FROM OLD.user_id
       OR (NOT public.is_admin(auth.uid()) AND (
         NEW.is_verified IS DISTINCT FROM OLD.is_verified
         OR (NEW.kyc_status IS DISTINCT FROM OLD.kyc_status AND
           (OLD.kyc_status NOT IN ('pending', 'rejected') OR NEW.kyc_status <> 'under_review'))
       )) THEN
      RAISE EXCEPTION 'Investor verification requires an administrator' USING ERRCODE = '42501';
    END IF;
  ELSIF TG_TABLE_NAME = 'startups' THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.is_featured OR NEW.is_dpiit_verified OR NEW.health_score IS NOT NULL
         OR NEW.total_views <> 0 OR NEW.total_likes <> 0 OR NEW.total_bookmarks <> 0
         OR NEW.reputation_score <> 0 THEN
        RAISE EXCEPTION 'Startup scores and verification are managed by the platform' USING ERRCODE = '42501';
      END IF;
    ELSIF NEW.founder_id IS DISTINCT FROM OLD.founder_id
       OR (NOT public.is_admin(auth.uid()) AND
         ROW(NEW.is_featured, NEW.is_dpiit_verified, NEW.health_score, NEW.total_views,
           NEW.total_likes, NEW.total_bookmarks, NEW.reputation_score)
         IS DISTINCT FROM ROW(OLD.is_featured, OLD.is_dpiit_verified, OLD.health_score, OLD.total_views,
           OLD.total_likes, OLD.total_bookmarks, OLD.reputation_score)) THEN
      RAISE EXCEPTION 'Startup scores and verification are managed by the platform' USING ERRCODE = '42501';
    END IF;
  ELSIF TG_TABLE_NAME = 'pitches' THEN
    IF NEW.startup_id IS DISTINCT FROM OLD.startup_id THEN
      RAISE EXCEPTION 'Pitch ownership is immutable' USING ERRCODE = '42501';
    END IF;
    IF NOT public.is_admin(auth.uid()) THEN
      IF ROW(NEW.reviewer_id, NEW.ai_analysis, NEW.ai_quality_score)
         IS DISTINCT FROM ROW(OLD.reviewer_id, OLD.ai_analysis, OLD.ai_quality_score) THEN
        RAISE EXCEPTION 'Only the platform may assign reviewers or set analysis' USING ERRCODE = '42501';
      END IF;
      IF actor_role = 'reviewer' AND OLD.reviewer_id = auth.uid() THEN
        IF (to_jsonb(NEW) - ARRAY['status', 'admin_notes', 'rejection_reason', 'changes_requested', 'updated_at'])
           IS DISTINCT FROM
           (to_jsonb(OLD) - ARRAY['status', 'admin_notes', 'rejection_reason', 'changes_requested', 'updated_at'])
           OR NEW.status NOT IN ('assigned', 'under_review', 'changes_requested', 'approved', 'rejected') THEN
          RAISE EXCEPTION 'Reviewers may only change review fields' USING ERRCODE = '42501';
        END IF;
      ELSIF ROW(NEW.admin_notes, NEW.rejection_reason, NEW.changes_requested)
         IS DISTINCT FROM ROW(OLD.admin_notes, OLD.rejection_reason, OLD.changes_requested)
         OR OLD.status NOT IN ('draft', 'changes_requested')
         OR NOT (NEW.status = OLD.status OR NEW.status IN ('draft', 'submitted', 'resubmitted')) THEN
        RAISE EXCEPTION 'Only drafts and requested changes can be edited by founders' USING ERRCODE = '42501';
      END IF;
    END IF;
  ELSIF TG_TABLE_NAME = 'connection_requests' THEN
    IF ROW(NEW.sender_id, NEW.receiver_id, NEW.message, NEW.created_at)
       IS DISTINCT FROM ROW(OLD.sender_id, OLD.receiver_id, OLD.message, OLD.created_at)
       OR OLD.status <> 'pending' OR NEW.status NOT IN ('accepted', 'rejected', 'blocked') THEN
      RAISE EXCEPTION 'The request has already been resolved' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER guard_user_fields BEFORE UPDATE ON public.users
FOR EACH ROW EXECUTE FUNCTION public.guard_platform_fields();
CREATE TRIGGER guard_investor_fields BEFORE INSERT OR UPDATE ON public.investors
FOR EACH ROW EXECUTE FUNCTION public.guard_platform_fields();
CREATE TRIGGER guard_startup_fields BEFORE INSERT OR UPDATE ON public.startups
FOR EACH ROW EXECUTE FUNCTION public.guard_platform_fields();
CREATE TRIGGER guard_pitch_fields BEFORE UPDATE ON public.pitches
FOR EACH ROW EXECUTE FUNCTION public.guard_platform_fields();
CREATE TRIGGER guard_connection_fields BEFORE UPDATE ON public.connection_requests
FOR EACH ROW EXECUTE FUNCTION public.guard_platform_fields();

DROP POLICY "connections_insert_auth" ON public.connection_requests;
CREATE POLICY connections_insert_pending ON public.connection_requests FOR INSERT TO authenticated
WITH CHECK (
  sender_id = (SELECT auth.uid()) AND status = 'pending'
  AND public.get_user_role(receiver_id) IN ('founder', 'investor')
  AND (public.get_user_role((SELECT auth.uid())) = 'founder' OR public.is_verified_investor((SELECT auth.uid())))
);

DROP POLICY "kyc_insert_own" ON public.kyc_documents;
CREATE POLICY kyc_insert_pending ON public.kyc_documents FOR INSERT TO authenticated WITH CHECK (
  status = 'pending' AND reviewer_id IS NULL AND reviewer_notes IS NULL AND reviewed_at IS NULL
  AND EXISTS (SELECT 1 FROM public.investors WHERE id = investor_id AND user_id = (SELECT auth.uid()))
);

CREATE POLICY active_user_updates ON public.users AS RESTRICTIVE FOR UPDATE TO authenticated
USING (public.get_user_role((SELECT auth.uid())) IS NOT NULL);

DO $$
DECLARE
  protected_table text;
BEGIN
  FOR protected_table IN SELECT tablename FROM pg_catalog.pg_tables
    WHERE schemaname = 'public' AND rowsecurity AND tablename <> 'users'
  LOOP
    EXECUTE format(
      'CREATE POLICY active_account ON public.%I AS RESTRICTIVE FOR ALL TO authenticated
       USING (public.get_user_role((SELECT auth.uid())) IS NOT NULL)', protected_table
    );
  END LOOP;
END;
$$;

DROP POLICY "users_select_public" ON public.users;
CREATE POLICY users_select_active ON public.users FOR SELECT USING (is_active);

REVOKE SELECT ON public.users FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, full_name, avatar_url, role, is_verified, is_active, bio,
  linkedin_url, twitter_url, website_url, location, timezone, email_verified,
  created_at, updated_at, last_login_at) ON public.users TO anon, authenticated;

CREATE FUNCTION public.get_my_profile()
RETURNS jsonb LANGUAGE sql SECURITY DEFINER STABLE SET search_path = ''
AS $$
  SELECT to_jsonb(u) - ARRAY['two_factor_secret', 'login_attempts', 'locked_until']
  FROM public.users u WHERE id = (SELECT auth.uid())
$$;
REVOKE ALL ON FUNCTION public.get_my_profile() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_profile() TO authenticated;

ALTER FUNCTION public.get_founder_stats(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_founder_stats(uuid) RENAME TO founder_stats_internal;
REVOKE ALL ON FUNCTION public.founder_stats_internal(uuid) FROM PUBLIC, anon, authenticated;
CREATE FUNCTION public.get_founder_stats(p_user_id uuid)
RETURNS jsonb LANGUAGE sql SECURITY DEFINER STABLE SET search_path = ''
AS $$
  SELECT public.founder_stats_internal(p_user_id)
  WHERE p_user_id = (SELECT auth.uid()) AND public.get_user_role(p_user_id) = 'founder'
$$;
REVOKE ALL ON FUNCTION public.get_founder_stats(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_founder_stats(uuid) TO authenticated;

-- Keep legacy counters and data processing functions from changing client privileges.
REVOKE EXECUTE ON FUNCTION public.handle_new_user(), public.sync_auth_profile(),
  public.guard_platform_fields(), public.handle_user_login() FROM PUBLIC, anon, authenticated;
