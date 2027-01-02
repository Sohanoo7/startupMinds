-- One atomic budget row per account and operation, shared by every app instance.
CREATE SCHEMA IF NOT EXISTS startupminds_internal;
REVOKE ALL ON SCHEMA startupminds_internal FROM PUBLIC, anon, authenticated;

CREATE TABLE startupminds_internal.request_budgets (
  actor_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  operation text NOT NULL,
  window_start timestamptz NOT NULL,
  hits integer NOT NULL CHECK (hits > 0),
  PRIMARY KEY (actor_id, operation)
);

CREATE FUNCTION public.consume_request_budget(p_operation text)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  actor uuid := auth.uid();
  request_limit integer;
  current_window timestamptz := date_trunc('minute', clock_timestamp());
  accepted integer;
BEGIN
  IF public.get_user_role(actor) IS NULL THEN
    RAISE EXCEPTION 'Active account required' USING ERRCODE = '42501';
  END IF;
  request_limit := CASE p_operation
    WHEN 'pitch_analysis' THEN 5
    WHEN 'pitch_restore' THEN 6
    WHEN 'health_score' THEN 12
    WHEN 'matchmaking' THEN 3
    ELSE NULL
  END;
  IF request_limit IS NULL THEN
    RAISE EXCEPTION 'Unknown operation' USING ERRCODE = '22023';
  END IF;

  INSERT INTO startupminds_internal.request_budgets AS budget
    (actor_id, operation, window_start, hits)
  VALUES (actor, p_operation, current_window, 1)
  ON CONFLICT (actor_id, operation) DO UPDATE
    SET window_start = current_window,
        hits = CASE WHEN budget.window_start < current_window THEN 1 ELSE budget.hits + 1 END
    WHERE budget.window_start < current_window
      OR (budget.window_start = current_window AND budget.hits < request_limit)
  RETURNING hits INTO accepted;

  RETURN CASE WHEN accepted IS NOT NULL THEN 0
    ELSE greatest(1, ceil(extract(epoch FROM current_window + interval '1 minute' - clock_timestamp()))::integer)
  END;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_request_budget(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_request_budget(text) TO authenticated;

-- RLS and the existing pitch guards apply to the restore and its audit record.
CREATE FUNCTION public.restore_pitch_version(p_version_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
DECLARE
  actor uuid := auth.uid();
  version_row public.pitch_versions%ROWTYPE;
  target public.pitches%ROWTYPE;
  restored public.pitches%ROWTYPE;
  contents jsonb;
BEGIN
  SELECT v.* INTO version_row
  FROM public.pitch_versions v JOIN public.pitches p ON p.id = v.pitch_id
  WHERE v.id = p_version_id AND v.startup_id = p.startup_id
    AND public.owns_startup(p.startup_id, actor);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Version not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT p.* INTO target FROM public.pitches p WHERE p.id = version_row.pitch_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pitch not found' USING ERRCODE = 'P0002';
  END IF;
  IF target.status NOT IN ('draft', 'changes_requested') THEN
    RAISE EXCEPTION 'Only editable pitches can be restored' USING ERRCODE = '23514';
  END IF;

  -- Saved versions may contain other keys. Only copy the pitch content.
  SELECT coalesce(jsonb_object_agg(key, value), '{}'::jsonb) INTO contents
  FROM jsonb_each(version_row.snapshot)
  WHERE key = ANY (ARRAY[
    'company_overview', 'problem_statement', 'pain_points', 'real_world_examples',
    'solution_description', 'technology_stack', 'proprietary_innovations', 'unique_value_proposition',
    'competitive_advantages', 'product_features', 'customer_segments', 'tam',
    'sam', 'som', 'market_trends', 'revenue_model',
    'pricing_strategy', 'scalability_plan', 'monthly_revenue', 'monthly_growth_rate',
    'total_customers', 'mrr', 'arr', 'partnerships',
    'awards', 'amount_raising', 'valuation_expectation', 'equity_offered',
    'use_of_funds', 'milestones_achieved', 'future_roadmap', 'demo_video_url'
  ]);
  restored := jsonb_populate_record(target, contents);

  UPDATE public.pitches SET
    status = 'draft',
    company_overview = restored.company_overview,
    problem_statement = restored.problem_statement,
    pain_points = restored.pain_points,
    real_world_examples = restored.real_world_examples,
    solution_description = restored.solution_description,
    technology_stack = restored.technology_stack,
    proprietary_innovations = restored.proprietary_innovations,
    unique_value_proposition = restored.unique_value_proposition,
    competitive_advantages = restored.competitive_advantages,
    product_features = restored.product_features,
    customer_segments = restored.customer_segments,
    tam = restored.tam,
    sam = restored.sam,
    som = restored.som,
    market_trends = restored.market_trends,
    revenue_model = restored.revenue_model,
    pricing_strategy = restored.pricing_strategy,
    scalability_plan = restored.scalability_plan,
    monthly_revenue = restored.monthly_revenue,
    monthly_growth_rate = restored.monthly_growth_rate,
    total_customers = restored.total_customers,
    mrr = restored.mrr,
    arr = restored.arr,
    partnerships = restored.partnerships,
    awards = restored.awards,
    amount_raising = restored.amount_raising,
    valuation_expectation = restored.valuation_expectation,
    equity_offered = restored.equity_offered,
    use_of_funds = restored.use_of_funds,
    milestones_achieved = restored.milestones_achieved,
    future_roadmap = restored.future_roadmap,
    demo_video_url = restored.demo_video_url
  WHERE id = target.id;

  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, new_data)
  VALUES (actor, 'pitch_version_restored', 'pitch', target.id,
    jsonb_build_object('restored_from_version', version_row.version, 'version_id', version_row.id));
END;
$$;

REVOKE ALL ON FUNCTION public.restore_pitch_version(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.restore_pitch_version(uuid) TO authenticated;

-- Dependency readiness exposes one boolean and reads no private records.
CREATE FUNCTION public.workspace_ready()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT to_regclass('public.pitches') IS NOT NULL
    AND to_regclass('startupminds_internal.request_budgets') IS NOT NULL
$$;
REVOKE ALL ON FUNCTION public.workspace_ready() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.workspace_ready() TO anon, authenticated;
